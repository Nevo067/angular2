import { ParameterDefinitionDTO } from '../../../core/models';

/** Payload API explicite pour créer / mettre à jour une définition de paramètre. */
export function toParameterDefinitionPayload(data: Partial<ParameterDefinitionDTO>): ParameterDefinitionDTO {
  return {
    id: data.id,
    code: data.code ?? '',
    label: data.label ?? '',
    valueType: data.valueType ?? 'STRING',
    description: data.description ?? '',
    allowMultiple: data.allowMultiple === true
  };
}
