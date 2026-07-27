export interface ParameterValueEntryDTO {
  valueString?: string | null;
  valueNumber?: number | null;
  enumOptionCode?: string | null;
}

export interface ActionParameterValueDTO {
  id?: number;
  parameterDefinitionCode: string;
  valueString?: string | null;
  valueNumber?: number | null;
  enumOptionCode?: string | null;
  sortOrder?: number;
  /** Upsert multi-valeurs (optionnel). */
  values?: ParameterValueEntryDTO[];
}
