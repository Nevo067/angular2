import { Injectable } from '@angular/core';
import { Observable, throwError } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { BaseApiService } from './base-api.service';
import { EnumOptionDTO, ParameterDefinitionDTO } from '../models';

@Injectable({ providedIn: 'root' })
export class ParameterDefinitionService extends BaseApiService {

  listDefinitions(): Observable<ParameterDefinitionDTO[]> {
    return this.get<ParameterDefinitionDTO[]>(`/parameters/definitions`);
  }

  /**
   * Charge une définition par code. Repli sur listDefinitions si GET /definitions/{code}
   * n'est pas disponible (backend non redéployé → 405).
   */
  getDefinition(code: string): Observable<ParameterDefinitionDTO> {
    return this.get<ParameterDefinitionDTO>(`/parameters/definitions/${encodeURIComponent(code)}`).pipe(
      catchError((err: Error) => {
        const message = err?.message ?? '';
        if (message.includes('405')) {
          return this.listDefinitions().pipe(
            map(defs => {
              const def = defs.find(d => d.code === code);
              if (!def) {
                throw new Error(`Définition introuvable : ${code}`);
              }
              return def;
            })
          );
        }
        return throwError(() => err);
      })
    );
  }

  listEnumOptions(definitionCode: string): Observable<EnumOptionDTO[]> {
    return this.get<EnumOptionDTO[]>(`/parameters/definitions/${encodeURIComponent(definitionCode)}/options`);
  }

  createDefinition(payload: ParameterDefinitionDTO): Observable<ParameterDefinitionDTO> {
    return this.post<ParameterDefinitionDTO>(`/parameters/definitions`, payload);
  }

  updateDefinition(code: string, payload: ParameterDefinitionDTO): Observable<ParameterDefinitionDTO> {
    return super.put<ParameterDefinitionDTO>(`/parameters/definitions/${encodeURIComponent(code)}`, payload);
  }

  deleteDefinition(code: string): Observable<any> {
    return super.delete(`/parameters/definitions/${encodeURIComponent(code)}`);
  }

  addEnumOption(definitionCode: string, payload: EnumOptionDTO): Observable<EnumOptionDTO> {
    return this.post<EnumOptionDTO>(`/parameters/definitions/${encodeURIComponent(definitionCode)}/options`, payload);
  }

  deleteEnumOption(definitionCode: string, optionId: number): Observable<any> {
    return super.delete(`/parameters/definitions/${encodeURIComponent(definitionCode)}/options/${optionId}`);
  }

  updateEnumOption(definitionCode: string, optionId: number, payload: Partial<EnumOptionDTO>): Observable<EnumOptionDTO> {
    return super.put<EnumOptionDTO>(
      `/parameters/definitions/${encodeURIComponent(definitionCode)}/options/${optionId}`,
      payload as EnumOptionDTO
    );
  }

  reorderEnumOptions(definitionCode: string, orderedIds: number[]): Observable<void> {
    return super.put<void>(
      `/parameters/definitions/${encodeURIComponent(definitionCode)}/options/reorder`,
      { orderedIds }
    );
  }
}
