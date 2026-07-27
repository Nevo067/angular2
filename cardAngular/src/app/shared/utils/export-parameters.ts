/**
 * Ligne JSON commune pour les valeurs de paramètres (action / condition / effet).
 * Mono-valeur : champs scalaires. Multi : tableau `values`.
 */
export interface ParameterExportEntry {
  valueString: string | null;
  valueNumber: number | null;
  enumOptionCode: string | null;
}

export interface ParameterExportRow {
  parameterDefinitionCode: string;
  valueString: string | null;
  valueNumber: number | null;
  enumOptionCode: string | null;
  /** Présent uniquement si plusieurs valeurs pour le même code. */
  values?: ParameterExportEntry[];
}

/** Entrée multi-valeur en entrée (alignée sur ParameterValueEntryDTO). */
export type ParameterValueLikeEntry = {
  valueString?: string | null;
  valueNumber?: number | null;
  enumOptionCode?: string | null;
};

export type ParameterValueLike = {
  parameterDefinitionCode: string;
  valueString?: string | null;
  valueNumber?: number | null;
  enumOptionCode?: string | null;
  sortOrder?: number;
  values?: ParameterValueLikeEntry[];
};

function toEntry(p: ParameterValueLike): ParameterExportEntry {
  return {
    valueString: p.valueString ?? null,
    valueNumber: p.valueNumber ?? null,
    enumOptionCode: p.enumOptionCode ?? null
  };
}

/**
 * Sérialise les paramètres pour l'export.
 * Plusieurs lignes du même code → une entrée avec `values[]`.
 */
export function serializeParameterValues(
  params: ParameterValueLike[] | undefined | null
): ParameterExportRow[] {
  if (!params?.length) {
    return [];
  }

  const byCode = new Map<string, ParameterValueLike[]>();
  for (const p of params) {
    const code = p.parameterDefinitionCode;
    if (!byCode.has(code)) {
      byCode.set(code, []);
    }
    byCode.get(code)!.push(p);
  }

  const result: ParameterExportRow[] = [];
  for (const [code, list] of byCode) {
    const sorted = [...list].sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));

    // Si déjà un payload avec values[], l'utiliser
    if (sorted.length === 1 && sorted[0].values && sorted[0].values.length > 0) {
      const entries = sorted[0].values.map(e => ({
        valueString: e.valueString ?? null,
        valueNumber: e.valueNumber ?? null,
        enumOptionCode: e.enumOptionCode ?? null
      }));
      if (entries.length === 1) {
        result.push({
          parameterDefinitionCode: code,
          ...entries[0]
        });
      } else {
        result.push({
          parameterDefinitionCode: code,
          ...entries[0],
          values: entries
        });
      }
      continue;
    }

    if (sorted.length === 1) {
      const e = toEntry(sorted[0]);
      result.push({
        parameterDefinitionCode: code,
        ...e
      });
      continue;
    }

    const entries = sorted.map(toEntry);
    result.push({
      parameterDefinitionCode: code,
      ...entries[0],
      values: entries
    });
  }
  return result;
}
