import { Component, Input, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatChipsModule } from '@angular/material/chips';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { ActionParameterService, ConditionParameterService, ParameterDefinitionService } from '../../../core/services';
import { ActionParameterValueDTO, ConditionParameterValueDTO, ParameterDefinitionDTO } from '../../../core/models';
import { forkJoin, of } from 'rxjs';

type OwnerType = 'action' | 'condition';

interface ParameterDisplay {
  code: string;
  label: string;
  valueType: string;
  displayValue: string;
}

@Component({
  selector: 'app-parameter-display',
  templateUrl: './parameter-display.component.html',
  styleUrls: ['./parameter-display.component.css'],
  standalone: true,
  imports: [CommonModule, MatChipsModule, MatIconModule, MatProgressSpinnerModule]
})
export class ParameterDisplayComponent implements OnInit {
  @Input() ownerId!: number;
  @Input() ownerType!: OwnerType;
  /** Requis si ownerType === 'condition' (paramètres par liaison effet/condition). */
  @Input() effectId?: number;

  parameters: ParameterDisplay[] = [];
  loading = true;
  error = false;

  constructor(
    private actionParameterService: ActionParameterService,
    private conditionParameterService: ConditionParameterService,
    private definitionService: ParameterDefinitionService
  ) {}

  ngOnInit(): void {
    this.loadParameters();
  }

  private loadParameters(): void {
    this.loading = true;
    this.error = false;

    const valuesObservable =
      this.ownerType === 'action'
        ? this.actionParameterService.list(this.ownerId)
        : this.ownerType === 'condition' && this.effectId != null
          ? this.conditionParameterService.list(this.effectId, this.ownerId)
          : of([]);

    forkJoin({
      values: valuesObservable,
      definitions: this.definitionService.listDefinitions()
    }).subscribe({
      next: ({ values, definitions }) => {
        this.parameters = this.mapParametersToDisplay(values, definitions);
        this.loading = false;
      },
      error: (error) => {
        console.error('Erreur lors du chargement des paramètres:', error);
        this.error = true;
        this.loading = false;
      }
    });
  }

  private formatScalar(
    definition: ParameterDefinitionDTO,
    value: ActionParameterValueDTO | ConditionParameterValueDTO
  ): string {
    if (definition.valueType === 'STRING') {
      return value.valueString != null && value.valueString !== '' ? value.valueString : '—';
    }
    if (definition.valueType === 'NUMBER' && value.valueNumber !== null && value.valueNumber !== undefined) {
      return value.valueNumber.toString();
    }
    if (definition.valueType === 'ENUM' && value.enumOptionCode) {
      return value.enumOptionCode;
    }
    return 'N/A';
  }

  private mapParametersToDisplay(
    values: (ActionParameterValueDTO | ConditionParameterValueDTO)[],
    definitions: ParameterDefinitionDTO[]
  ): ParameterDisplay[] {
    const definitionMap = new Map(definitions.map(d => [d.code, d]));
    const byCode = new Map<string, (ActionParameterValueDTO | ConditionParameterValueDTO)[]>();

    for (const value of values) {
      const code = value.parameterDefinitionCode;
      if (!byCode.has(code)) {
        byCode.set(code, []);
      }
      byCode.get(code)!.push(value);
    }

    const result: ParameterDisplay[] = [];
    for (const [code, list] of byCode) {
      const sorted = [...list].sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
      const definition = definitionMap.get(code);
      if (!definition) {
        result.push({
          code,
          label: code,
          valueType: 'UNKNOWN',
          displayValue: sorted.map(v => this.formatScalar({ code, label: code, valueType: 'STRING' }, v)).join(', ')
        });
        continue;
      }

      const displayValue = sorted.map(v => this.formatScalar(definition, v)).join(', ');
      result.push({
        code: definition.code,
        label: definition.label,
        valueType: definition.valueType,
        displayValue
      });
    }
    return result;
  }

  getTypeColor(valueType: string): string {
    switch (valueType) {
      case 'STRING':
        return 'primary';
      case 'NUMBER':
        return 'accent';
      case 'ENUM':
        return 'warn';
      default:
        return 'basic';
    }
  }

  getTypeIcon(valueType: string): string {
    switch (valueType) {
      case 'STRING':
        return 'text_fields';
      case 'NUMBER':
        return 'pin';
      case 'ENUM':
        return 'list';
      default:
        return 'help';
    }
  }
}
