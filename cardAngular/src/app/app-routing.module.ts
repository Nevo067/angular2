import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { CardListComponent } from './features/cards/components/card-list/card-list.component';
import { ActionListComponent } from './features/actions/components/action-list/action-list.component';
import { ConditionListComponent } from './features/conditions/components/condition-list/condition-list.component';
import { ConditionParametersPageComponent } from './features/conditions/components/condition-parameters-page/condition-parameters-page.component';
import { ConditionParameterCatalogPageComponent } from './features/conditions/components/condition-parameter-catalog-page/condition-parameter-catalog-page.component';
import { EffectListComponent } from './features/effects/components/effect-list/effect-list.component';
import { EffectParametersPageComponent } from './features/effects/components/effect-parameters-page/effect-parameters-page.component';
import { ActionParametersPageComponent } from './features/actions/components/action-parameters-page/action-parameters-page.component';
import { ParameterDefinitionListComponent } from './features/parameters/components/parameter-definition-list/parameter-definition-list.component';
import { LoginComponent } from './features/auth/components/login/login.component';
import { AuthGuard } from './core/guards/auth.guard';

const routes: Routes = [
  { path: 'login', component: LoginComponent },
  { path: '', redirectTo: '/cards', pathMatch: 'full' },
  { path: 'cards', component: CardListComponent, canActivate: [AuthGuard] },
  { path: 'actions', component: ActionListComponent, canActivate: [AuthGuard] },
  { path: 'actions/:id/parameters', component: ActionParametersPageComponent, canActivate: [AuthGuard] },
  { path: 'conditions', component: ConditionListComponent, canActivate: [AuthGuard] },
  { path: 'conditions/:id/parameter-definitions', component: ConditionParameterCatalogPageComponent, canActivate: [AuthGuard] },
  { path: 'effects', component: EffectListComponent, canActivate: [AuthGuard] },
  { path: 'effects/:effectId/conditions/:conditionId/parameters', component: ConditionParametersPageComponent, canActivate: [AuthGuard] },
  { path: 'effects/:id/parameters', component: EffectParametersPageComponent, canActivate: [AuthGuard] },
  { path: 'parameters', component: ParameterDefinitionListComponent, canActivate: [AuthGuard] },
  { path: '**', redirectTo: '/cards' }
];

@NgModule({
  imports: [RouterModule.forRoot(routes)],
  exports: [RouterModule]
})
export class AppRoutingModule { }
