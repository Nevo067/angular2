import {
  attachParameterDefinitions,
  serializeParameterValues,
  serializeParameterDefinitions
} from './export-parameters';

describe('serializeParameterValues', () => {
  it('exporte une valeur scalaire sans tableau values', () => {
    const result = serializeParameterValues([
      { parameterDefinitionCode: 'DAMAGE', valueNumber: 2, sortOrder: 0 }
    ]);
    expect(result.length).toBe(1);
    expect(result[0].parameterDefinitionCode).toBe('DAMAGE');
    expect(result[0].valueNumber).toBe(2);
    expect(result[0].values).toBeUndefined();
  });

  it('regroupe plusieurs lignes du même code en values[]', () => {
    const result = serializeParameterValues([
      { parameterDefinitionCode: 'DAMAGE', valueNumber: 2, sortOrder: 0 },
      { parameterDefinitionCode: 'DAMAGE', valueNumber: 4, sortOrder: 1 },
      { parameterDefinitionCode: 'DAMAGE', valueNumber: 6, sortOrder: 2 }
    ]);
    expect(result.length).toBe(1);
    expect(result[0].values?.length).toBe(3);
    expect(result[0].values?.map(v => v.valueNumber)).toEqual([2, 4, 6]);
    expect(result[0].valueNumber).toBe(2);
  });

  it('trie par sortOrder avant regroupement', () => {
    const result = serializeParameterValues([
      { parameterDefinitionCode: 'TARGETS', valueString: 'C', sortOrder: 2 },
      { parameterDefinitionCode: 'TARGETS', valueString: 'A', sortOrder: 0 },
      { parameterDefinitionCode: 'TARGETS', valueString: 'B', sortOrder: 1 }
    ]);
    expect(result[0].values?.map(v => v.valueString)).toEqual(['A', 'B', 'C']);
  });

  it('conserve plusieurs codes distincts', () => {
    const result = serializeParameterValues([
      { parameterDefinitionCode: 'A', valueNumber: 1, sortOrder: 0 },
      { parameterDefinitionCode: 'B', valueNumber: 2, sortOrder: 0 }
    ]);
    expect(result.length).toBe(2);
    expect(result.every(r => r.values === undefined)).toBeTrue();
  });

  it('utilise values[] du payload upsert si déjà présent', () => {
    const result = serializeParameterValues([
      {
        parameterDefinitionCode: 'DAMAGE',
        values: [
          { valueNumber: 2 },
          { valueNumber: 4 }
        ]
      }
    ]);
    expect(result[0].values?.length).toBe(2);
    expect(result[0].values?.map(v => v.valueNumber)).toEqual([2, 4]);
  });
});

describe('serializeParameterDefinitions', () => {
  it('exporte allowMultiple et valueType', () => {
    const result = serializeParameterDefinitions([
      {
        code: 'DAMAGE',
        label: 'Dégâts',
        valueType: 'NUMBER',
        allowMultiple: true,
        description: 'Liste de dégâts'
      }
    ]);
    expect(result).toEqual([
      {
        code: 'DAMAGE',
        label: 'Dégâts',
        valueType: 'NUMBER',
        allowMultiple: true,
        description: 'Liste de dégâts'
      }
    ]);
  });
});

describe('attachParameterDefinitions', () => {
  it('ajoute parameterDefinitions au payload', () => {
    const payload = attachParameterDefinitions(
      { exportVersion: '1.4', items: [] },
      [{ code: 'X', label: 'X', valueType: 'STRING', allowMultiple: false }]
    );
    expect(payload.parameterDefinitions.length).toBe(1);
    expect(payload.exportVersion).toBe('1.4');
  });
});
