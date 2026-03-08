(function () {
    class IfcAutofixAssistant {
        constructor() {
            this.autofixPack = null;
            this.normalizationPack = null;
        }

        async ensureConfigLoaded() {
            if (this.autofixPack && this.normalizationPack) return;

            const [autofixRes, normalizationRes] = await Promise.all([
                fetch('/config/validation/autofix-phase1.json'),
                fetch('/config/validation/source-normalization.default.json')
            ]);

            if (!autofixRes.ok || !normalizationRes.ok) {
                throw new Error('Could not load autofix configuration files');
            }

            this.autofixPack = await autofixRes.json();
            this.normalizationPack = await normalizationRes.json();
        }

        buildProposals(model, validatorProfile) {
            const proposals = [];
            proposals.push(...this.buildNormalizationProposals(model));
            proposals.push(...this.buildStandardsAutofixProposals(model, validatorProfile));
            proposals.push(...this.buildGuidedAndReviewOnlyProposals(model));
            return proposals;
        }

        buildNormalizationProposals(model) {
            const proposals = [];
            const pack = this.normalizationPack;
            const allObjects = Array.from(model.objectIndex.values());

            for (const obj of allObjects) {
                for (const alias of (pack.property_name_canonicalization || [])) {
                    const prop = this.findProperty(obj, alias.psetName, alias.sourceName);
                    if (!prop) continue;
                    if (this.findProperty(obj, alias.psetName, alias.targetName)) continue;
                    proposals.push(this.makeProposal({
                        originCategory: 'source_normalization',
                        ruleId: alias.normalizationId,
                        title: `Canonicalize property name ${alias.sourceName} → ${alias.targetName}`,
                        operationType: 'rename_property',
                        confidence: 'high',
                        autoApplicable: true,
                        obj,
                        targetPath: `${alias.psetName}.${alias.sourceName}`,
                        beforeValue: prop.value,
                        afterValue: prop.value,
                        reason: 'Exact explicit alias map match.',
                        sourceEvidence: { mapping: alias, sourcePath: prop.path },
                        reversible: true,
                        payload: { action: 'renameProperty', psetName: alias.psetName, from: alias.sourceName, to: alias.targetName }
                    }));
                }

                for (const op of (pack.safe_value_normalization || [])) {
                    const prop = this.findProperty(obj, op.psetName, op.fieldName);
                    if (!prop || prop.value == null) continue;
                    const value = String(prop.value);
                    let next = value;

                    if (op.operation === 'trim_semicolon_list') {
                        next = value.split(';').map(x => x.trim()).filter(Boolean).join(';');
                    }
                    if (op.operation === 'parse_comma_decimal') {
                        const normalized = value.replace(',', '.').trim();
                        if (/^[-+]?\d+(\.\d+)?$/.test(normalized)) next = normalized;
                    }
                    if (op.operation === 'dash_to_null') {
                        if (value.trim() === '-') next = null;
                    }
                    if (op.operation === 'fire_rating_spacing') {
                        const m = value.match(/^(EI|REI|R)\s+(\d+)$/i);
                        if (m) next = `${m[1].toUpperCase()}${m[2]}`;
                    }

                    if (next === value) continue;
                    proposals.push(this.makeProposal({
                        originCategory: 'source_normalization',
                        ruleId: op.normalizationId,
                        title: `Normalize value in ${op.psetName}.${op.fieldName}`,
                        operationType: op.operation,
                        confidence: 'high',
                        autoApplicable: true,
                        obj,
                        targetPath: `${op.psetName}.${op.fieldName}`,
                        beforeValue: value,
                        afterValue: next,
                        reason: 'Configured deterministic normalization.',
                        sourceEvidence: { normalization: op },
                        reversible: true,
                        payload: { action: 'setPropertyValue', psetName: op.psetName, fieldName: op.fieldName, value: next }
                    }));
                }

                for (const rule of (pack.safe_revit_backfills || [])) {
                    const existing = this.findProperty(obj, rule.targetPset, rule.targetProperty);
                    if (existing && String(existing.value || '').trim() !== '') continue;
                    if (rule.appliesToIfcType && !rule.appliesToIfcType.includes(obj.ifcType)) continue;

                    let derived = null;
                    if (rule.strategy === 'from_colon_delimited_name') {
                        const name = obj.name || '';
                        if (!name.includes(':')) continue;
                        const parts = name.split(':').map(x => x.trim()).filter(Boolean);
                        if (parts.length >= 2) derived = parts[1];
                    }
                    if (rule.strategy === 'space_reference_from_name_longname') {
                        const name = obj.name || '';
                        const longName = obj.longName || '';
                        if (!longName) continue;
                        derived = name.includes(':') ? longName : `${longName} ${name}`.trim();
                    }

                    if (!derived) continue;
                    proposals.push(this.makeProposal({
                        originCategory: 'source_normalization',
                        ruleId: rule.normalizationId,
                        title: `Backfill ${rule.targetPset}.${rule.targetProperty}`,
                        operationType: 'backfill_reference',
                        confidence: 'high',
                        autoApplicable: true,
                        obj,
                        targetPath: `${rule.targetPset}.${rule.targetProperty}`,
                        beforeValue: null,
                        afterValue: derived,
                        reason: 'Evidence-backed deterministic exporter pattern.',
                        sourceEvidence: { backfill: rule, sourceName: obj.name, sourceLongName: obj.longName },
                        reversible: true,
                        payload: { action: 'setPropertyValue', psetName: rule.targetPset, fieldName: rule.targetProperty, value: derived, ensurePset: true }
                    }));
                }
            }

            return proposals;
        }

        buildStandardsAutofixProposals(model, profile) {
            const proposals = [];
            const rules = this.autofixPack.safe_rules || [];

            for (const obj of model.occurrences) {
                for (const rule of rules) {
                    if (rule.ruleId === 'NS8360-2_2021__4.1__nons_reference_on_occurrences') {
                        const pset = this.findPset(obj, 'NONS_Reference');
                        if (!pset) {
                            proposals.push(this.makeProposal({
                                originCategory: 'standards_autofix',
                                ruleId: rule.ruleId,
                                title: 'Ensure NONS_Reference exists on occurrence',
                                operationType: 'ensure_property_set',
                                confidence: 'high',
                                autoApplicable: true,
                                obj,
                                targetPath: 'NONS_Reference',
                                beforeValue: 'missing',
                                afterValue: 'present',
                                reason: 'Required property set is missing.',
                                sourceEvidence: { rule },
                                reversible: true,
                                payload: { action: 'ensurePset', psetName: 'NONS_Reference' }
                            }));
                        }
                    }

                    if (rule.ruleId === 'NS8360-2_2021__4.4__no_signs_in_split_fields') {
                        const fields = new Set(rule.split_field_names || []);
                        for (const prop of obj.properties) {
                            if (!fields.has(prop.name)) continue;
                            const token = (rule.forbidden_prefix_tokens_by_field[prop.name] || []).find(t => String(prop.value || '').startsWith(t));
                            if (!token) continue;
                            const cleaned = String(prop.value).slice(token.length);
                            proposals.push(this.makeProposal({
                                originCategory: 'standards_autofix',
                                ruleId: rule.ruleId,
                                title: `Strip leading sign from ${prop.name}`,
                                operationType: 'strip_prefix_sign',
                                confidence: 'high',
                                autoApplicable: true,
                                obj,
                                targetPath: prop.path,
                                beforeValue: prop.value,
                                afterValue: cleaned,
                                reason: 'Configured sign token must not appear in split field.',
                                sourceEvidence: { token, field: prop.name },
                                reversible: true,
                                payload: { action: 'setPropertyValue', psetName: prop.psetName, fieldName: prop.name, value: cleaned }
                            }));
                        }
                    }

                    if (rule.ruleId === 'NS8360-2_2021__5.2__aggregate_with_defined_signs_and_dots') {
                        const source = rule.combined_id_source_priority || [];
                        const values = Object.fromEntries(source.map(name => [name, this.findPropertyAny(obj, name)?.value || '']));
                        if (!values.RefPriSysLoc || !values.RefPriSysOcc || !values.RefCompOcc) continue;
                        const composed = `++${values.RefPriSysLoc}=${values.RefPriSysOcc}-${values.RefCompOcc}`;
                        const targetPath = rule.combined_id_target_path || 'NONS_Reference.RefString';
                        const [targetPset, targetProp] = targetPath.split('.');
                        const current = this.findProperty(obj, targetPset, targetProp);
                        if (current && String(current.value || '').trim() && !rule.allow_overwrite_derived_combined_id) continue;

                        proposals.push(this.makeProposal({
                            originCategory: 'standards_autofix',
                            ruleId: rule.ruleId,
                            title: `Compose ${targetProp} from atomic fields`,
                            operationType: 'compose_combined_id',
                            confidence: 'high',
                            autoApplicable: true,
                            obj,
                            targetPath,
                            beforeValue: current?.value || null,
                            afterValue: composed,
                            reason: 'Atomic split fields satisfy minimum profile and are deterministic.',
                            sourceEvidence: { values, targetPath },
                            reversible: true,
                            payload: { action: 'setPropertyValue', psetName: targetPset, fieldName: targetProp, value: composed, ensurePset: true }
                        }));
                    }

                    if (rule.ruleId === 'NS8360-2_2021__5.3.5__component_code_required') {
                        const refCompClass = this.findPropertyAny(obj, 'RefCompClass');
                        if (refCompClass && String(refCompClass.value || '').trim()) continue;
                        const type = this.findPropertyAny(obj, 'RefCompType')?.value || '';
                        const occ = this.findPropertyAny(obj, 'RefCompOcc')?.value || '';
                        const src = type || occ;
                        const m = String(src).match(/^([A-Za-z]{1,3})/);
                        if (!m) continue;
                        const derived = m[1];
                        proposals.push(this.makeProposal({
                            originCategory: 'standards_autofix',
                            ruleId: rule.ruleId,
                            title: 'Derive RefCompClass from deterministic source',
                            operationType: 'derive_from_other_fields',
                            confidence: 'high',
                            autoApplicable: true,
                            obj,
                            targetPath: 'NONS_Reference.RefCompClass',
                            beforeValue: null,
                            afterValue: derived,
                            reason: 'Derived from RefCompType/RefCompOcc using configured parse rule.',
                            sourceEvidence: { source: src },
                            reversible: true,
                            payload: { action: 'setPropertyValue', psetName: 'NONS_Reference', fieldName: 'RefCompClass', value: derived, ensurePset: true }
                        }));
                    }

                    if (rule.ruleId === 'NS8360-2_2021__5.3.5__component_type_number_required') {
                        const existing = this.findPropertyAny(obj, 'RefCompTypeNo1');
                        if (existing && String(existing.value || '').trim()) continue;
                        const compType = String(this.findPropertyAny(obj, 'RefCompType')?.value || '');
                        const m = compType.match(/(\d+)$/);
                        if (!m) continue;
                        const derived = m[1];
                        proposals.push(this.makeProposal({
                            originCategory: 'standards_autofix',
                            ruleId: rule.ruleId,
                            title: 'Derive RefCompTypeNo1 from RefCompType',
                            operationType: 'derive_from_other_fields',
                            confidence: 'high',
                            autoApplicable: true,
                            obj,
                            targetPath: 'NONS_Reference.RefCompTypeNo1',
                            beforeValue: null,
                            afterValue: derived,
                            reason: 'Suffix digits in RefCompType can be copied losslessly.',
                            sourceEvidence: { source: compType },
                            reversible: true,
                            payload: { action: 'setPropertyValue', psetName: 'NONS_Reference', fieldName: 'RefCompTypeNo1', value: derived, ensurePset: true }
                        }));
                    }
                }
            }

            return proposals;
        }

        buildGuidedAndReviewOnlyProposals(model) {
            const proposals = [];

            for (const obj of model.occurrences) {
                for (const prop of obj.properties.filter(p => p.psetName === 'NONS_Reference')) {
                    if (!prop.name.startsWith('Ref')) {
                        proposals.push(this.makeProposal({
                            originCategory: 'guided_suggestion',
                            ruleId: 'NS8360-2_2021__4.2__ref_prefix_for_identification_properties',
                            title: `Rename ${prop.name} to Ref* convention`,
                            operationType: 'rename_property',
                            confidence: 'medium',
                            autoApplicable: false,
                            obj,
                            targetPath: prop.path,
                            beforeValue: prop.value,
                            afterValue: prop.value,
                            reason: 'Identification property should use Ref prefix via explicit alias maps.',
                            sourceEvidence: { currentName: prop.name },
                            reversible: true,
                            payload: { action: 'noop' }
                        }));
                    }
                }

                const localRef = obj.properties.find(p => p.name === 'Reference' && p.psetName !== 'NONS_Reference' && p.value);
                if (localRef) {
                    proposals.push(this.makeProposal({
                        originCategory: 'review_only',
                        ruleId: 'review_only_local_reference_surrogate',
                        title: 'Local Reference may be surrogate for RefCompType',
                        operationType: 'review_only',
                        confidence: 'low',
                        autoApplicable: false,
                        obj,
                        targetPath: localRef.path,
                        beforeValue: localRef.value,
                        afterValue: null,
                        reason: 'Requires manual semantic confirmation; never auto-applied.',
                        sourceEvidence: { localReferencePath: localRef.path },
                        reversible: false,
                        payload: { action: 'noop' }
                    }));
                }
            }

            return proposals;
        }

        applySelectedFixes(model, proposals) {
            const selected = proposals.filter(p => p.selected && p.autoApplicable);
            const appliedFixes = [];

            for (const fix of selected) {
                const obj = model.objectIndex.get(fix.expressId);
                if (!obj) continue;
                const applied = this.applyFix(obj, fix);
                if (applied) appliedFixes.push(applied);
            }

            return {
                patchedModel: model,
                appliedFixes,
                summary: {
                    totalSelected: selected.length,
                    totalApplied: appliedFixes.length,
                    totalSkipped: selected.length - appliedFixes.length
                }
            };
        }

        applyFix(obj, fix) {
            const payload = fix.payload || {};
            if (payload.action === 'ensurePset') {
                if (!this.findPset(obj, payload.psetName)) {
                    obj.propertySets.push({ psetId: null, psetName: payload.psetName });
                }
                return this.toApplied(fix);
            }

            if (payload.action === 'renameProperty') {
                const prop = this.findProperty(obj, payload.psetName, payload.from);
                if (!prop) return null;
                if (this.findProperty(obj, payload.psetName, payload.to)) return null;
                prop.name = payload.to;
                prop.path = `${payload.psetName}.${payload.to}`;
                return this.toApplied(fix);
            }

            if (payload.action === 'setPropertyValue') {
                if (payload.ensurePset && !this.findPset(obj, payload.psetName)) {
                    obj.propertySets.push({ psetId: null, psetName: payload.psetName });
                }

                let prop = this.findProperty(obj, payload.psetName, payload.fieldName);
                if (!prop) {
                    obj.properties.push({
                        psetName: payload.psetName,
                        name: payload.fieldName,
                        value: payload.value,
                        valueType: typeof payload.value === 'number' ? 'number' : 'text',
                        path: `${payload.psetName}.${payload.fieldName}`
                    });
                } else if ((prop.value == null || String(prop.value).trim() === '') || fix.ruleId.includes('__4.4__') || fix.originCategory === 'source_normalization') {
                    prop.value = payload.value;
                } else {
                    return null;
                }
                return this.toApplied(fix);
            }

            return null;
        }

        buildPatchReport({ fileName, originalSummary, patchedSummary, proposals, appliedFixes }) {
            return {
                fileName,
                createdAt: new Date().toISOString(),
                ifcWriteBackImplemented: false,
                summary: {
                    originalIssues: originalSummary?.totalIssues || 0,
                    patchedIssues: patchedSummary?.totalIssues || 0,
                    issueReduction: (originalSummary?.totalIssues || 0) - (patchedSummary?.totalIssues || 0),
                    proposals: proposals.length,
                    applied: appliedFixes.length
                },
                proposals,
                appliedFixes
            };
        }

        exportPatchReportCsv(report) {
            const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
            const lines = [[
                'fixId', 'originCategory', 'ruleId', 'operationType', 'expressId', 'ifcType', 'targetPath', 'beforeValue', 'afterValue', 'applied'
            ].join(',')];
            const appliedSet = new Set((report.appliedFixes || []).map(a => a.fixId));
            for (const p of report.proposals || []) {
                lines.push([
                    esc(p.fixId), esc(p.originCategory), esc(p.ruleId), esc(p.operationType), esc(p.expressId), esc(p.ifcType),
                    esc(p.targetPath), esc(p.beforeValue), esc(p.afterValue), esc(appliedSet.has(p.fixId) ? 'yes' : 'no')
                ].join(','));
            }
            return lines.join('\n');
        }

        toApplied(fix) {
            return {
                fixId: fix.fixId,
                ruleId: fix.ruleId,
                originCategory: fix.originCategory,
                expressId: fix.expressId,
                targetPath: fix.targetPath,
                beforeValue: fix.beforeValue,
                afterValue: fix.afterValue,
                appliedAt: new Date().toISOString()
            };
        }

        makeProposal(input) {
            return {
                fixId: this.newFixId(),
                originCategory: input.originCategory,
                ruleId: input.ruleId,
                title: input.title,
                operationType: input.operationType,
                confidence: input.confidence,
                autoApplicable: input.autoApplicable,
                expressId: input.obj.expressId,
                ifcType: input.obj.ifcType,
                objectName: input.obj.name || '',
                globalId: input.obj.globalId || null,
                targetPath: input.targetPath,
                beforeValue: input.beforeValue,
                afterValue: input.afterValue,
                reason: input.reason,
                sourceEvidence: input.sourceEvidence,
                reversible: input.reversible,
                selected: !!input.autoApplicable,
                payload: input.payload || {}
            };
        }

        newFixId() {
            return `fix_${Math.random().toString(36).slice(2, 10)}`;
        }

        findPset(obj, psetName) {
            return obj.propertySets.find(p => p.psetName === psetName);
        }

        findProperty(obj, psetName, name) {
            return obj.properties.find(p => p.psetName === psetName && p.name === name);
        }

        findPropertyAny(obj, name) {
            return obj.properties.find(p => p.name === name && p.value != null && String(p.value).trim() !== '');
        }
    }

    window.IfcAutofixAssistant = IfcAutofixAssistant;
})();
