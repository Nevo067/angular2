import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatDialog } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatChipsModule } from '@angular/material/chips';
import { ParameterDefinitionService } from '../../../../core/services';
import { ParameterDefinitionDTO } from '../../../../core/models';
import { ParameterDefinitionEditDialogComponent } from '../parameter-definition-edit-dialog/parameter-definition-edit-dialog.component';
import { toParameterDefinitionPayload } from '../../utils/parameter-definition-payload';

@Component({
  selector: 'app-parameter-definition-list',
  templateUrl: './parameter-definition-list.component.html',
  styleUrls: ['./parameter-definition-list.component.css'],
  standalone: true,
  imports: [CommonModule, MatButtonModule, MatIconModule, MatChipsModule]
})
export class ParameterDefinitionListComponent implements OnInit {
  definitions: ParameterDefinitionDTO[] = [];
  loading = false;

  constructor(
    private parameterService: ParameterDefinitionService,
    private dialog: MatDialog
  ) {}

  ngOnInit(): void {
    this.loadDefinitions();
  }

  loadDefinitions(): void {
    this.loading = true;
    this.parameterService.listDefinitions().subscribe({
      next: (defs) => {
        this.definitions = defs;
        this.loading = false;
      },
      error: (error) => {
        console.error('Erreur lors du chargement des définitions:', error);
        this.loading = false;
      }
    });
  }

  addDefinition(): void {
    this.openDefinitionDialog();
  }

  editDefinition(def: ParameterDefinitionDTO): void {
    this.openDefinitionDialog(def);
  }

  deleteDefinition(def: ParameterDefinitionDTO): void {
    if (confirm(`Êtes-vous sûr de vouloir supprimer la définition "${def.label}" ?`)) {
      this.parameterService.deleteDefinition(def.code).subscribe({
        next: () => {
          console.log('Définition supprimée avec succès');
          this.loadDefinitions();
        },
        error: (error: any) => {
          console.error('Erreur lors de la suppression:', error);
          alert('Erreur lors de la suppression');
        }
      });
    }
  }

  private openDefinitionDialog(def?: ParameterDefinitionDTO): void {
    const dialogRef = this.dialog.open(ParameterDefinitionEditDialogComponent, {
      width: '600px',
      maxHeight: '90vh',
      data: { definition: def },
      disableClose: true
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        this.saveDefinition(result);
      }
    });
  }

  private saveDefinition(data: ParameterDefinitionDTO): void {
    const payload = toParameterDefinitionPayload(data);
    if (data.id) {
      this.parameterService.updateDefinition(data.code, payload).subscribe({
        next: (saved) => {
          this.upsertDefinition(saved);
          console.log('Définition modifiée avec succès');
        },
        error: (error: any) => {
          console.error('Erreur lors de la modification:', error);
          alert('Erreur lors de la modification');
        }
      });
    } else {
      this.parameterService.createDefinition(payload).subscribe({
        next: (saved) => {
          this.upsertDefinition(saved);
          console.log('Définition créée avec succès');
        },
        error: (error: any) => {
          console.error('Erreur lors de la création:', error);
          alert('Erreur lors de la création: ' + error.message);
        }
      });
    }
  }

  private upsertDefinition(saved: ParameterDefinitionDTO): void {
    const idx = this.definitions.findIndex(d => d.code === saved.code);
    if (idx >= 0) {
      this.definitions = [
        ...this.definitions.slice(0, idx),
        saved,
        ...this.definitions.slice(idx + 1)
      ];
    } else {
      this.definitions = [...this.definitions, saved];
    }
  }

  getValueTypeClass(valueType: string): string {
    return `type-badge-${valueType.toLowerCase()}`;
  }
}
