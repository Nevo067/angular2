import { ParameterValueEntryDTO } from './action-parameter-value.model';

export interface ConditionParameterValueDTO {
  id?: number;
  parameterDefinitionCode: string;
  valueString?: string | null;
  valueNumber?: number | null;
  enumOptionCode?: string | null;
  sortOrder?: number;
  values?: ParameterValueEntryDTO[];
}
