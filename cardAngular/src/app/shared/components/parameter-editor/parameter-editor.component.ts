import { Component, EventEmitter, Input, OnInit, OnChanges, Output, SimpleChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormArray, FormBuilder, FormGroup, Validators } from '@angular/forms';
import {
  ActionParameterValueDTO,
  ConditionParameterValueDTO,
  EffectParameterValueDTO,
  EnumOptionDTO,
  ParameterDefinitionDTO,
  ParameterValueEntryDTO,
  ParameterValueType
} from '../../../core/models';
import { ParameterDefinitionService } from '../../../core/services';
import { ReactiveFormsModule } from '@angular/forms';

type OwnerType = 'action' | 'condition' | 'effect';
type ParamValueDTO = ActionParameterValueDTO | ConditionParameterValueDTO | EffectParameterValueDTO;

@Component({
  selector: 'app-parameter-editor',
  templateUrl: './parameter-editor.component.html',
  styleUrls: ['./parameter-editor.component.css'],
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule]
})
export class ParameterEditorComponent implements OnInit, OnChanges {
  @Input() ownerType: OwnerType = 'action';
  @Input() ownerId!: number;
  @Input() effectId?: number;
  @Input() actionId?: number;
  @Input() definitions: ParameterDefinitionDTO[] = [];
  @Input() currentValues: ParamValueDTO[] = [];

  @Output() save = new EventEmitter<ParamValueDTO[]>();
  @Output() remove = new EventEmitter<number>();

  form!: FormGroup;
  optionsByCode = new Map<string, EnumOptionDTO[]>();
  private lastDefsSignature = '';
  private lastValuesSignature = '';

  constructor(private fb: FormBuilder, private paramDefSrv: ParameterDefinitionService) {}

  ngOnInit(): void {
    this.form = this.fb.group({
      items: this.fb.array([])
    });
    this.initItems();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (!this.form || (!changes['currentValues'] && !changes['definitions'])) {
      return;
    }

    if (!this.definitions || this.definitions.length === 0) {
      return;
    }

    const defsSignature = this.getDefinitionsSignature(this.definitions);
    const valuesSignature = this.getValuesSignature(this.currentValues);
    const defsChangedMeaningfully = defsSignature !== this.lastDefsSignature;
    const valuesChangedMeaningfully = valuesSignature !== this.lastValuesSignature;

    if (!defsChangedMeaningfully && !valuesChangedMeaningfully) {
      return;
    }

    if (defsChangedMeaningfully) {
      this.optionsByCode.clear();
    }

    while (this.items.length !== 0) {
      this.items.removeAt(0);
    }
    this.initItems();
  }

  get items(): FormArray {
    return this.form.get('items') as FormArray;
  }

  valuesArray(i: number): FormArray {
    return this.items.at(i).get('values') as FormArray;
  }

  isMulti(def: ParameterDefinitionDTO | undefined): boolean {
    return !!def?.allowMultiple;
  }

  private groupValuesByCode(): Map<string, ParamValueDTO[]> {
    const map = new Map<string, ParamValueDTO[]>();
    for (const v of this.currentValues ?? []) {
      const code = v.parameterDefinitionCode;
      if (!map.has(code)) {
        map.set(code, []);
      }
      map.get(code)!.push(v);
    }
    for (const [, list] of map) {
      list.sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
    }
    return map;
  }

  private initItems(): void {
    const byCode = this.groupValuesByCode();

    for (const def of this.definitions) {
      this.loadOptions(def.code);
    }

    for (const def of this.definitions) {
      const existingList = byCode.get(def.code) ?? [];
      const existing = existingList[0] as any;
      const enabled = existingList.length > 0;

      let initialValueString = existing?.valueString || null;
      let initialEnumOptionCode = existing?.enumOptionCode || null;

      if (def.valueType === 'STRING' && existing?.enumOptionCode && !existing?.valueString) {
        initialValueString = existing.enumOptionCode;
      } else if (def.valueType === 'STRING' && existing?.valueString && !existing?.enumOptionCode) {
        initialEnumOptionCode = existing.valueString;
      }

      const valuesFa = this.fb.array(
        existingList.length > 0
          ? existingList.map(row => this.createValueGroup(def, row))
          : [this.createValueGroup(def, null)]
      );

      const group = this.fb.group({
        enabled: [enabled],
        parameterDefinitionCode: [def.code, Validators.required],
        valueString: [initialValueString],
        valueNumber: [
          existing != null && existing.valueNumber !== null && existing.valueNumber !== undefined
            ? existing.valueNumber
            : null
        ],
        enumOptionCode: [initialEnumOptionCode],
        values: valuesFa
      });
      this.applyValidators(group, def.valueType, def.code);
      this.items.push(group);
    }

    this.lastDefsSignature = this.getDefinitionsSignature(this.definitions);
    this.lastValuesSignature = this.getValuesSignature(this.currentValues);
  }

  private createValueGroup(def: ParameterDefinitionDTO, row: ParamValueDTO | null): FormGroup {
    const anyRow = row as any;
    let valueString = anyRow?.valueString ?? null;
    let enumOptionCode = anyRow?.enumOptionCode ?? null;
    if (def.valueType === 'STRING' && anyRow?.enumOptionCode && !anyRow?.valueString) {
      valueString = anyRow.enumOptionCode;
    } else if (def.valueType === 'STRING' && anyRow?.valueString && !anyRow?.enumOptionCode) {
      enumOptionCode = anyRow.valueString;
    }
    return this.fb.group({
      valueString: [valueString],
      valueNumber: [
        anyRow != null && anyRow.valueNumber !== null && anyRow.valueNumber !== undefined
          ? anyRow.valueNumber
          : null
      ],
      enumOptionCode: [enumOptionCode]
    });
  }

  addValue(i: number, def: ParameterDefinitionDTO): void {
    this.valuesArray(i).push(this.createValueGroup(def, null));
  }

  removeValue(i: number, valueIndex: number): void {
    const fa = this.valuesArray(i);
    if (fa.length <= 1) {
      fa.at(0).patchValue({ valueString: null, valueNumber: null, enumOptionCode: null });
      return;
    }
    fa.removeAt(valueIndex);
  }

  private getDefinitionsSignature(defs: ParameterDefinitionDTO[]): string {
    return defs
      .map(d => `${d.code}|${d.valueType}|${d.label ?? ''}|${d.allowMultiple ? 1 : 0}`)
      .join('||');
  }

  private getValuesSignature(values: ParamValueDTO[]): string {
    return values
      .map(v => {
        const anyV: any = v as any;
        return [
          v.parameterDefinitionCode ?? '',
          anyV.valueString ?? '',
          anyV.valueNumber ?? '',
          anyV.enumOptionCode ?? '',
          anyV.sortOrder ?? ''
        ].join('|');
      })
      .sort()
      .join('||');
  }

  private applyValidators(group: FormGroup, type: ParameterValueType, defCode?: string): void {
    group.get('valueString')!.clearValidators();
    group.get('valueNumber')!.clearValidators();
    group.get('enumOptionCode')!.clearValidators();
    group.get('valueString')!.updateValueAndValidity();
    group.get('valueNumber')!.updateValueAndValidity();
    group.get('enumOptionCode')!.updateValueAndValidity();
  }

  onToggle(i: number, def: ParameterDefinitionDTO): void {
    const group = this.items.at(i) as FormGroup;
    const enabled = group.get('enabled')!.value;
    if (!enabled) {
      group.patchValue({ valueString: null, valueNumber: null, enumOptionCode: null });
      const fa = this.valuesArray(i);
      while (fa.length > 1) {
        fa.removeAt(fa.length - 1);
      }
      if (fa.length === 1) {
        fa.at(0).patchValue({ valueString: null, valueNumber: null, enumOptionCode: null });
      }
    } else if (this.isMulti(def) && this.valuesArray(i).length === 0) {
      this.valuesArray(i).push(this.createValueGroup(def, null));
    }
    this.applyValidators(group, def.valueType, def.code);
  }

  loadOptions(defCode: string): void {
    if (this.optionsByCode.has(defCode)) return;
    this.paramDefSrv.listEnumOptions(defCode).subscribe({
      next: (opts) => {
        this.optionsByCode.set(defCode, opts ?? []);
        this.applyEnumDefaultAfterOptionsLoaded(defCode);
      },
      error: () => {
        this.optionsByCode.set(defCode, []);
      }
    });
  }

  private applyEnumDefaultAfterOptionsLoaded(defCode: string): void {
    const opts = this.optionsByCode.get(defCode);
    if (!opts?.length || !this.form) {
      return;
    }
    this.items.controls.forEach((ctrl, idx) => {
      const def = this.definitions[idx];
      if (!def || def.code !== defCode || def.valueType !== 'ENUM') {
        return;
      }
      const g = ctrl as FormGroup;
      if (!g.get('enabled')?.value) {
        return;
      }
      if (this.isMulti(def)) {
        this.valuesArray(idx).controls.forEach(vc => {
          const cur = vc.get('enumOptionCode')?.value;
          if (cur == null || cur === '') {
            vc.patchValue({ enumOptionCode: opts[0].code }, { emitEvent: false });
          }
        });
      } else {
        const cur = g.get('enumOptionCode')?.value;
        if (cur == null || cur === '') {
          g.patchValue({ enumOptionCode: opts[0].code }, { emitEvent: false });
        }
      }
    });
  }

  hasOptions(defCode: string): boolean {
    const options = this.optionsByCode.get(defCode);
    return options !== undefined && options.length > 0;
  }

  submit(): void {
    this.items.controls.forEach(control => {
      control.markAllAsTouched();
    });

    if (this.form.valid) {
      this.save.emit(this.getCurrentValues());
    }
  }

  getCurrentValues(): ParamValueDTO[] {
    return this.items.controls
      .map((g, index) => {
        const def = this.definitions[index];
        const v = g.value;
        if (!v.enabled) return null;

        if (this.isMulti(def)) {
          return this.buildMultiPayload(def, v.values ?? []);
        }
        return this.buildSinglePayload(def, v);
      })
      .filter((v: any) => v !== null) as ParamValueDTO[];
  }

  private attachOwnerFields(base: any): any | null {
    if (this.ownerType === 'effect') {
      if (this.effectId === undefined || this.actionId === undefined) {
        console.error('effectId and actionId are required for effect parameters');
        return null;
      }
      base.effectId = this.effectId;
      base.actionId = this.actionId;
    }
    return base;
  }

  private entryFromRaw(def: ParameterDefinitionDTO, raw: any): ParameterValueEntryDTO {
    const hasOpts = this.hasOptions(def.code);
    const entry: ParameterValueEntryDTO = {
      valueString: null,
      valueNumber: null,
      enumOptionCode: null
    };

    if (def.valueType === 'STRING' && hasOpts) {
      const selectedOptionCode = raw.valueString || raw.enumOptionCode;
      const str =
        selectedOptionCode != null && String(selectedOptionCode).trim() !== ''
          ? String(selectedOptionCode)
          : '';
      entry.valueString = str;
      entry.enumOptionCode = str || null;
      return entry;
    }

    if (def.valueType === 'ENUM') {
      const opts = this.optionsByCode.get(def.code) ?? [];
      let code = raw.enumOptionCode as string | null;
      if ((code == null || code === '') && opts.length > 0) {
        code = opts[0].code;
      }
      entry.enumOptionCode = code ?? null;
      return entry;
    }

    if (def.valueType === 'STRING') {
      const s = raw.valueString;
      entry.valueString = s != null ? String(s) : '';
      return entry;
    }

    if (def.valueType === 'NUMBER') {
      const n = raw.valueNumber;
      if (n === null || n === undefined || n === '') {
        entry.valueNumber = 0;
      } else {
        entry.valueNumber = typeof n === 'number' ? n : Number(n);
      }
      return entry;
    }

    entry.valueString = raw.valueString ?? null;
    entry.valueNumber = raw.valueNumber ?? null;
    return entry;
  }

  private buildSinglePayload(def: ParameterDefinitionDTO, raw: any): ParamValueDTO | null {
    const entry = this.entryFromRaw(def, raw);
    const basePayload: any = {
      parameterDefinitionCode: def.code,
      valueString: entry.valueString ?? null,
      valueNumber: entry.valueNumber ?? null,
      enumOptionCode: entry.enumOptionCode ?? null
    };
    return this.attachOwnerFields(basePayload);
  }

  private buildMultiPayload(def: ParameterDefinitionDTO, rawValues: any[]): ParamValueDTO | null {
    const values = (rawValues ?? []).map(r => this.entryFromRaw(def, r));
    const first = values[0];
    const basePayload: any = {
      parameterDefinitionCode: def.code,
      valueString: first?.valueString ?? null,
      valueNumber: first?.valueNumber ?? null,
      enumOptionCode: first?.enumOptionCode ?? null,
      values
    };
    return this.attachOwnerFields(basePayload);
  }
}
