(function () {
    class IfcValidator {
        constructor() {
            this.rulePack = null;
            this.profile = null;
            this.lastRun = null;
            this.scopeSubclassMap = {
                IfcDistributionElement: new Set([
                    'IFCDISTRIBUTIONELEMENT', 'IFCFLOWSEGMENT', 'IFCFLOWFITTING', 'IFCFLOWTERMINAL', 'IFCFLOWCONTROLLER',
                    'IFCFLOWMOVINGDEVICE', 'IFCFLOWSTORAGEDEVICE', 'IFCFLOWTREATMENTDEVICE', 'IFCFLOWINSTRUMENT', 'IFCENERGYCONVERSIONDEVICE',
                    'IFCELECTRICALELEMENT', 'IFCTRANSPORTELEMENT', 'IFCDISTRIBUTIONCHAMBERELEMENT', 'IFCDISTRIBUTIONCONTROLELEMENT'
                ]),
                IfcBuildingElement: new Set([
                    'IFCBUILDINGELEMENT', 'IFCWALL', 'IFCWALLSTANDARDCASE', 'IFCSLAB', 'IFCROOF', 'IFCDOOR', 'IFCWINDOW',
                    'IFCCOLUMN', 'IFCBEAM', 'IFCSTAIR', 'IFCRAILING', 'IFCCURTAINWALL', 'IFCCOVERING', 'IFCPLATE', 'IFCMEMBER', 'IFCFOOTING'
                ]),
                IfcFurnishingElement: new Set(['IFCFURNISHINGELEMENT', 'IFCFURNITURE', 'IFCSYSTEMFURNITUREELEMENT'])
            };
        }

        async ensureConfigLoaded() {
            if (this.rulePack && this.profile) return;

            const [rulePackRes, profileRes] = await Promise.all([
                fetch('/config/validation/rule-pack.ns8360-ns3457.phase1.json'),
                fetch('/config/validation/project-profile.default.json')
            ]);

            if (!rulePackRes.ok || !profileRes.ok) {
                throw new Error('Could not load validator configuration files');
            }

            this.rulePack = await rulePackRes.json();
            this.profile = await profileRes.json();
        }

        async validateIfcFile(file) {
            await this.ensureConfigLoaded();
            const model = await this.buildModelIndex(file);
            return this.validateModel(model, { fileName: file?.name || 'unknown.ifc' });
        }

        validateModel(model, options = {}) {
            const enabledRules = (this.rulePack.rules || []).filter(r => r.enabled);
            const issues = [];
            for (const rule of enabledRules) {
                const generated = this.executeRule(rule, model);
                issues.push(...generated);
            }

            const summary = this.buildSummary(issues, model);
            this.lastRun = {
                timestamp: new Date().toISOString(),
                fileName: options.fileName || 'unknown.ifc',
                rulePackVersion: this.rulePack.version || 'unknown',
                rulePackName: this.rulePack.name || 'unknown',
                profileVersion: this.profile.version || 'unknown',
                profileName: this.profile.name || 'unknown',
                summary,
                issues
            };

            return this.lastRun;
        }

        executeRule(rule, model) {
            switch (rule.family) {
                case 'property_set_presence': return this.runPropertySetPresence(rule, model);
                case 'required_property': return this.runRequiredProperty(rule, model);
                case 'naming': return this.runNaming(rule, model);
                case 'pattern': return this.runPattern(rule, model);
                case 'data_type': return this.runDataType(rule, model);
                case 'consistency': return this.runConsistency(rule, model);
                case 'uniqueness': return this.runUniqueness(rule, model);
                default: return [];
            }
        }

        buildSummary(issues, model) {
            const bySeverity = { error: 0, warning: 0, info: 0 };
            for (const issue of issues) {
                bySeverity[issue.severity] = (bySeverity[issue.severity] || 0) + 1;
            }
            return {
                totalIssues: issues.length,
                errors: bySeverity.error || 0,
                warnings: bySeverity.warning || 0,
                infos: bySeverity.info || 0,
                objectsInScope: model.occurrences.length,
                modelEntityCount: model.entities.size
            };
        }

        async buildModelIndex(file) {
            const text = await file.text();
            const statements = this.parseStatements(text);
            const entities = new Map();

            for (const stmt of statements) {
                const m = stmt.match(/^#(\d+)\s*=\s*([A-Z0-9_]+)\s*\((.*)\)\s*;$/is);
                if (!m) continue;
                entities.set(Number(m[1]), {
                    id: Number(m[1]),
                    type: m[2].toUpperCase(),
                    argsRaw: m[3],
                    statement: stmt,
                    refs: this.extractRefs(stmt)
                });
            }

            const psetById = new Map();
            const propById = new Map();
            const propertiesByPset = new Map();
            const psetsByEntity = new Map();
            const typeByOccurrence = new Map();

            for (const entity of entities.values()) {
                if (entity.type === 'IFCPROPERTYSET') {
                    const name = this.extractSingleQuoted(entity.statement, 2);
                    psetById.set(entity.id, { id: entity.id, name: name || '' });
                }
                if (entity.type === 'IFCPROPERTYSINGLEVALUE') {
                    const name = this.extractSingleQuoted(entity.statement, 1);
                    const nominalMatch = entity.statement.match(/IFCPROPERTYSINGLEVALUE\s*\([^,]*,[^,]*,[^,]*,\s*([^,\)]*)/i);
                    const nominalRaw = nominalMatch ? nominalMatch[1].trim() : '$';
                    const parsedValue = this.parseIfcNominalValue(nominalRaw);
                    propById.set(entity.id, {
                        id: entity.id,
                        name: name || '',
                        value: parsedValue.value,
                        valueType: parsedValue.type,
                        raw: nominalRaw
                    });
                }
            }

            for (const entity of entities.values()) {
                if (entity.type === 'IFCPROPERTYSET') {
                    const args = this.splitTopLevelArgs(entity.argsRaw);
                    const propIds = this.parseRefList(args[4]);
                    propertiesByPset.set(entity.id, propIds.filter(id => propById.has(id)));
                }
                if (entity.type === 'IFCRELDEFINESBYPROPERTIES') {
                    const args = this.splitTopLevelArgs(entity.argsRaw);
                    const related = this.parseRefList(args[4]);
                    const psetRefs = this.parseRefList(args[5]);
                    const psetId = psetRefs[0];
                    if (!psetId) continue;
                    const psetName = psetById.get(psetId)?.name || '';
                    for (const objId of related) {
                        if (!psetsByEntity.has(objId)) psetsByEntity.set(objId, []);
                        psetsByEntity.get(objId).push({ psetId, psetName });
                    }
                }
                if (entity.type === 'IFCRELDEFINESBYTYPE') {
                    const args = this.splitTopLevelArgs(entity.argsRaw);
                    const occIds = this.parseRefList(args[4]);
                    const typeRefs = this.parseRefList(args[5]);
                    const typeId = typeRefs[0];
                    if (!typeId) continue;
                    for (const occId of occIds) {
                        typeByOccurrence.set(occId, typeId);
                    }
                }
            }

            const objectIndex = new Map();
            const occurrences = [];
            const typeObjects = new Set();

            for (const entity of entities.values()) {
                if (!entity.type.startsWith('IFC') || entity.type.startsWith('IFCREL') || entity.type.startsWith('IFCPROPERTY') || entity.type === 'IFCPROPERTYSET') {
                    continue;
                }

                const psets = psetsByEntity.get(entity.id) || [];
                const propsFlat = this.flattenPropertiesForEntity(psets, propertiesByPset, propById);
                const globalId = this.extractSingleQuoted(entity.statement, 1) || null;
                const name = this.extractSingleQuoted(entity.statement, 3) || this.extractSingleQuoted(entity.statement, 2) || null;
                const longName = this.extractSingleQuoted(entity.statement, 4) || null;

                const item = {
                    expressId: entity.id,
                    ifcType: this.toIfcCase(entity.type),
                    ifcTypeUpper: entity.type,
                    globalId,
                    name,
                    longName,
                    propertySets: psets,
                    properties: propsFlat
                };
                objectIndex.set(entity.id, item);

                if (entity.type.endsWith('TYPE') || entity.type.includes('TYPE')) {
                    typeObjects.add(entity.id);
                }
            }

            for (const obj of objectIndex.values()) {
                if (!typeObjects.has(obj.expressId) && this.isInOccurrenceScope(obj.ifcTypeUpper)) {
                    occurrences.push(obj);
                }
            }

            return {
                fileName: file.name,
                entities,
                objectIndex,
                occurrences,
                typeByOccurrence
            };
        }

        parseStatements(content) {
            const lines = content.replace(/\r/g, '').split('\n');
            const statements = [];
            let current = '';
            for (const line of lines) {
                const trimmed = line.trim();
                if (!trimmed) continue;
                current += trimmed + ' ';
                if (trimmed.endsWith(';')) {
                    statements.push(current.trim());
                    current = '';
                }
            }
            return statements;
        }

        extractRefs(str) {
            const refs = [];
            const rx = /#(\d+)/g;
            let m;
            while ((m = rx.exec(str)) !== null) refs.push(Number(m[1]));
            return refs;
        }

        extractSingleQuoted(statement, nth) {
            const rx = /'([^']*)'/g;
            let m;
            let i = 0;
            while ((m = rx.exec(statement)) !== null) {
                i++;
                if (i === nth) return m[1];
            }
            return null;
        }

        parseIfcNominalValue(raw) {
            if (!raw || raw === '$') return { value: null, type: 'null' };
            const textMatch = raw.match(/IFC[A-Z]+\('([^']*)'\)/i);
            if (textMatch) return { value: textMatch[1], type: 'text' };
            const numMatch = raw.match(/IFC(?:INTEGER|REAL|NUMBER|COUNTMEASURE)\(([-+]?[0-9]*\.?[0-9]+)\)/i);
            if (numMatch) return { value: numMatch[1], type: 'number' };
            const boolMatch = raw.match(/IFCBOOLEAN\((\.T\.|\.F\.)\)/i);
            if (boolMatch) return { value: boolMatch[1] === '.T.' ? 'true' : 'false', type: 'boolean' };
            const quoted = raw.match(/'([^']*)'/);
            if (quoted) return { value: quoted[1], type: 'text' };
            return { value: raw, type: 'raw' };
        }

        flattenPropertiesForEntity(psets, propertiesByPset, propById) {
            const props = [];
            for (const psetRef of psets) {
                const propIds = propertiesByPset.get(psetRef.psetId) || [];
                for (const id of propIds) {
                    const p = propById.get(id);
                    if (!p) continue;
                    props.push({
                        psetName: psetRef.psetName,
                        name: p.name,
                        value: p.value,
                        valueType: p.valueType,
                        path: `${psetRef.psetName}.${p.name}`
                    });
                }
            }
            return props;
        }

        isInOccurrenceScope(ifcTypeUpper) {
            const scope = this.profile.component_occurrence_entity_scope || [];
            for (const scopeBase of scope) {
                const set = this.scopeSubclassMap[scopeBase] || new Set([scopeBase.toUpperCase()]);
                if (set.has(ifcTypeUpper)) return true;
            }
            return false;
        }

        toIfcCase(upper) {
            return upper.slice(0, 1) + upper.slice(1).toLowerCase();
        }

        getProp(obj, propName) {
            return obj.properties.find(p => p.name === propName && p.value != null && String(p.value).trim() !== '');
        }

        hasPset(obj, psetName) {
            return obj.propertySets.some(p => p.psetName === psetName);
        }

        issue(rule, obj, data) {
            return {
                ruleId: rule.id,
                title: rule.title,
                severity: rule.severity || 'warning',
                message: data.message,
                suggestedFix: data.suggestedFix || '',
                ifcType: obj.ifcType,
                expressId: obj.expressId,
                globalId: obj.globalId,
                label: obj.name,
                propertyPath: data.propertyPath || '',
                expected: data.expected ?? '',
                actual: data.actual ?? '',
                evidence: data.evidence || {}
            };
        }

        runPropertySetPresence(rule, model) {
            const issues = [];
            const name = rule.params.propertySet;
            for (const obj of model.occurrences) {
                if (!this.hasPset(obj, name)) {
                    issues.push(this.issue(rule, obj, {
                        message: `Missing required property set ${name}`,
                        suggestedFix: `Add property set ${name} to this occurrence.`,
                        expected: name,
                        actual: 'Missing',
                        evidence: { propertySets: obj.propertySets.map(x => x.psetName) }
                    }));
                }
            }
            return issues;
        }

        runRequiredProperty(rule, model) {
            const issues = [];
            const propName = rule.params.property;
            for (const obj of model.occurrences) {
                const prop = this.getProp(obj, propName);
                if (!prop) {
                    issues.push(this.issue(rule, obj, {
                        message: `Missing required property ${propName}`,
                        suggestedFix: `Set ${propName} in NONS_Reference or the mapped property set.`,
                        propertyPath: `*.${propName}`,
                        expected: propName,
                        actual: 'Missing'
                    }));
                }
            }
            return issues;
        }

        runNaming(rule, model) {
            const issues = [];

            if (rule.id === 'NS8360-2_2021__4.2__ref_prefix_for_identification_properties') {
                for (const obj of model.occurrences) {
                    for (const p of obj.properties.filter(x => x.psetName === 'NONS_Reference')) {
                        if (!p.name.startsWith(rule.params.mustStartWith || 'Ref')) {
                            issues.push(this.issue(rule, obj, {
                                message: `Identification property must start with Ref: ${p.name}`,
                                suggestedFix: `Rename ${p.name} to Ref... convention.`,
                                propertyPath: p.path,
                                expected: (rule.params.mustStartWith || 'Ref') + '*',
                                actual: p.name
                            }));
                        }
                    }
                }
                return issues;
            }

            if (rule.id === 'NS8360-2_2021__4.2-5.4__standard_property_names') {
                const allow = rule.params.allowList || [];
                const allowsWildcard = allow.filter(x => x.endsWith('*')).map(x => x.replace('*', ''));
                const allowsFixed = new Set(allow.filter(x => !x.endsWith('*')));

                for (const obj of model.occurrences) {
                    for (const p of obj.properties.filter(x => x.psetName === 'NONS_Reference' && x.name.startsWith('Ref'))) {
                        const okFixed = allowsFixed.has(p.name);
                        const okWild = allowsWildcard.some(prefix => p.name.startsWith(prefix));
                        if (!okFixed && !okWild) {
                            issues.push(this.issue(rule, obj, {
                                message: `Non-standard Ref property name: ${p.name}`,
                                suggestedFix: 'Use one of the approved standard property names.',
                                propertyPath: p.path,
                                expected: allow.join(', '),
                                actual: p.name
                            }));
                        }
                    }
                }
            }

            return issues;
        }

        runPattern(rule, model) {
            const issues = [];

            if (rule.id === 'NS8360-2_2021__4.4__no_signs_in_split_fields') {
                const fields = new Set(rule.params.fields || []);
                const prefixes = rule.params.disallowedPrefixes || [];
                for (const obj of model.occurrences) {
                    for (const p of obj.properties) {
                        if (!fields.has(p.name)) continue;
                        const value = (p.value ?? '').toString().trim();
                        if (!value) continue;
                        const bad = prefixes.find(pre => value.startsWith(pre));
                        if (bad) {
                            issues.push(this.issue(rule, obj, {
                                message: `Split field ${p.name} contains disallowed prefix ${bad}`,
                                suggestedFix: `Store sign token in combined field only, not in ${p.name}.`,
                                propertyPath: p.path,
                                expected: 'No sign prefix',
                                actual: value
                            }));
                        }
                    }
                }
            }

            if (rule.id === 'NS8360-2_2021__5.2__aggregate_with_defined_signs_and_dots') {
                const mode = this.profile.tfm_profile?.combined;
                if (mode !== 'minimum') {
                    for (const obj of model.occurrences.slice(0, 1)) {
                        issues.push(this.issue(rule, obj, {
                            message: `Unsupported combined TFM mode for phase 1: ${mode}`,
                            suggestedFix: 'Use tfm_profile.combined = "minimum" in project profile.',
                            expected: 'minimum',
                            actual: mode || 'undefined'
                        }));
                    }
                    return issues;
                }

                const field = rule.params.combinedField || 'RefString';
                const regex = new RegExp(rule.params.minimumCombinedRegex);
                for (const obj of model.occurrences) {
                    const p = this.getProp(obj, field);
                    if (!p || p.value == null || String(p.value).trim() === '') continue;
                    const value = String(p.value).trim();
                    if (!regex.test(value)) {
                        issues.push(this.issue(rule, obj, {
                            message: `Combined TFM value does not match minimum format`,
                            suggestedFix: `Use format ${rule.params.formatDescription}`,
                            propertyPath: p.path,
                            expected: rule.params.formatDescription,
                            actual: value
                        }));
                    }
                }
            }

            return issues;
        }

        runDataType(rule, model) {
            const issues = [];
            const numericOptional = new Set(this.profile.level2_numeric_fields || []);
            const aggregatedFields = new Set(rule.params.aggregatedFields || ['RefString']);

            for (const obj of model.occurrences) {
                for (const p of obj.properties) {
                    if (aggregatedFields.has(p.name) && p.valueType !== 'text' && p.valueType !== 'null' && p.value != null) {
                        issues.push(this.issue(rule, obj, {
                            message: `${p.name} should be text in phase-1 profile`,
                            suggestedFix: `Store ${p.name} as IFC text value.`,
                            propertyPath: p.path,
                            expected: 'text',
                            actual: p.valueType
                        }));
                    }

                    if (numericOptional.has(p.name) && p.value != null) {
                        const v = String(p.value).trim();
                        if (v !== '' && !/^\d+$/.test(v) && p.valueType === 'number') {
                            issues.push(this.issue(rule, obj, {
                                message: `${p.name} has non-integer numeric value`,
                                suggestedFix: `Use integer value for ${p.name} when numeric is used.`,
                                propertyPath: p.path,
                                expected: 'integer digits',
                                actual: v
                            }));
                        }
                    }
                }
            }
            return issues;
        }

        extractCodePrefix(value) {
            if (!value) return '';
            const clean = String(value).replace(/^\+\+/, '').replace(/^=/, '').trim();
            const m = clean.match(/^([A-Za-z0-9]+)/);
            return m ? m[1] : '';
        }

        runConsistency(rule, model) {
            const issues = [];
            for (const occ of model.occurrences) {
                const typeId = model.typeByOccurrence.get(occ.expressId);
                if (!typeId) continue;
                const typeObj = model.objectIndex.get(typeId);
                if (!typeObj) continue;

                const occRefCompClass = this.getProp(occ, rule.params.occurrenceProperty || 'RefCompClass')?.value;
                const typeRefCompClass = this.getProp(typeObj, rule.params.typeProperty || 'RefCompClass')?.value;

                let occCode = occRefCompClass ? String(occRefCompClass) : '';
                let typeCode = typeRefCompClass ? String(typeRefCompClass) : '';

                if (!occCode) {
                    const fallback = this.getProp(occ, rule.params.fallbackOccurrenceCombinedField || 'RefCompOcc')?.value;
                    occCode = this.extractCodePrefix(fallback);
                }
                if (!typeCode) {
                    const fallback = this.getProp(typeObj, rule.params.fallbackTypeCombinedField || 'RefCompType')?.value;
                    typeCode = this.extractCodePrefix(fallback);
                }

                if (!occCode || !typeCode) continue;

                if (occCode !== typeCode) {
                    issues.push(this.issue(rule, occ, {
                        message: `Occurrence and type component code mismatch (${occCode} vs ${typeCode})`,
                        suggestedFix: 'Align RefCompClass (or derived component code) between occurrence and its type.',
                        propertyPath: 'RefCompClass',
                        expected: typeCode,
                        actual: occCode,
                        evidence: { typeExpressId: typeObj.expressId, occurrenceCode: occCode, typeCode }
                    }));
                }
            }
            return issues;
        }

        runUniqueness(rule, model) {
            const issues = [];
            const scope = (this.profile.component_occurrence_uniqueness_scope || '').split('+').filter(Boolean);
            if (!scope.length) return issues;

            const seen = new Map();
            for (const obj of model.occurrences) {
                const keyParts = scope.map(prop => this.getProp(obj, prop)?.value || '');
                if (keyParts.some(v => !v)) continue;
                const key = keyParts.join('|');
                if (seen.has(key)) {
                    const first = seen.get(key);
                    issues.push(this.issue(rule, obj, {
                        message: `Uniqueness scope collision with express #${first.expressId}`,
                        suggestedFix: 'Adjust component occurrence identity fields to be unique in configured scope.',
                        expected: 'Unique key',
                        actual: key,
                        evidence: { scope, duplicateOf: first.expressId }
                    }));
                } else {
                    seen.set(key, obj);
                }
            }
            return issues;
        }

        filterIssues(run, filter) {
            if (!run) return [];
            const q = (filter.search || '').toLowerCase().trim();
            return run.issues.filter(issue => {
                if (filter.severity && filter.severity !== 'all' && issue.severity !== filter.severity) return false;
                if (filter.ruleId && filter.ruleId !== 'all' && issue.ruleId !== filter.ruleId) return false;
                if (filter.ifcType && filter.ifcType !== 'all' && issue.ifcType !== filter.ifcType) return false;
                if (q) {
                    const hay = `${issue.message} ${issue.ruleId} ${issue.ifcType} ${issue.expressId} ${issue.propertyPath || ''}`.toLowerCase();
                    if (!hay.includes(q)) return false;
                }
                return true;
            });
        }

        exportJson(run) {
            return JSON.stringify(run, null, 2);
        }

        exportCsv(run) {
            const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
            const lines = [[
                'ruleId', 'severity', 'message', 'ifcType', 'expressId', 'globalId', 'propertyPath', 'expected', 'actual'
            ].join(',')];

            for (const i of run.issues) {
                lines.push([
                    esc(i.ruleId), esc(i.severity), esc(i.message), esc(i.ifcType), esc(i.expressId), esc(i.globalId), esc(i.propertyPath), esc(i.expected), esc(i.actual)
                ].join(','));
            }

            return lines.join('\n');
        }
    }

    window.IfcValidator = IfcValidator;
})();
