# Export JSON — paramètres multi-valeurs (Unity)

Ce document décrit comment lire les **valeurs de paramètres** dans les fichiers JSON exportés par l’admin Angular (cartes, actions, effets, conditions). Version d’export cible : **`1.4`**.

## En-tête commun (v1.4+)

Tous les exports récents incluent :

| Champ | Type | Description |
|-------|------|-------------|
| `exportVersion` | string | `"1.4"` = multi-valeurs + `parameterDefinitions` |
| `exportDate` | string | Date ISO 8601 |
| `parameterDefinitions` | array | Catalogue des définitions (code, type, allowMultiple) |
| `items` ou `cards` | array | Contenu métier (selon le type d’export) |

## Catalogue `parameterDefinitions[]`

Chaque entrée :

```json
{
  "code": "DAMAGE",
  "label": "Dégâts",
  "valueType": "NUMBER",
  "allowMultiple": true,
  "description": "Liste de dégâts successifs"
}
```

| Champ | Usage Unity |
|-------|-------------|
| `code` | Clé pour retrouver les valeurs (`parameterDefinitionCode`) |
| `valueType` | `STRING`, `NUMBER` ou `ENUM` |
| `allowMultiple` | `true` = attendre 0 ou N valeurs ; lire `values[]` si présent |

Construire un dictionnaire `code → definition` au chargement pour typer la lecture.

## Valeurs dans `parameters[]`

Les paramètres apparaissent sous les actions, conditions, effets, etc. Deux formes :

### Mono-valeur (comportement historique)

Pas de tableau `values` :

```json
{
  "parameterDefinitionCode": "PHASE",
  "valueString": null,
  "valueNumber": null,
  "enumOptionCode": "Draw"
}
```

**Lecture Unity :**

```csharp
// Pseudo-code
string code = row["parameterDefinitionCode"];
var def = definitions[code];
switch (def.valueType) {
  case "STRING": return row["valueString"];
  case "NUMBER": return row["valueNumber"];
  case "ENUM": return row["enumOptionCode"];
}
```

### Multi-valeurs (v1.4)

Plusieurs valeurs du même type, regroupées :

```json
{
  "parameterDefinitionCode": "DAMAGE",
  "valueString": null,
  "valueNumber": 2,
  "enumOptionCode": null,
  "values": [
    { "valueString": null, "valueNumber": 2, "enumOptionCode": null },
    { "valueString": null, "valueNumber": 4, "enumOptionCode": null },
    { "valueString": null, "valueNumber": 6, "enumOptionCode": null }
  ]
}
```

**Règle de lecture recommandée :**

1. Si `values` est présent et non vide → utiliser **`values`** (liste ordonnée).
2. Sinon → utiliser les champs scalaires (`valueString`, `valueNumber`, `enumOptionCode`) comme une liste d’**un seul** élément.
3. Croiser avec `parameterDefinitions[code].allowMultiple` pour valider / afficher.

```csharp
List<object> ReadParameterValues(JObject row, ParameterDefinition def) {
    if (row["values"] is JArray arr && arr.Count > 0) {
        return arr.Select(ReadSingleEntry).ToList();
    }
    return new List<object> { ReadSingleEntry(row) };
}
```

Les champs scalaires du parent dupliquent **la première** entrée de `values[]` (rétrocompatibilité avec les lecteurs v1.0–1.3).

## Où trouver les paramètres selon l’export

| Export | Emplacement des paramètres |
|--------|---------------------------|
| **cartes** (`cartes_export`) | `cards[].effects[].actions[].parameters`, `effectLinkParameters`, `conditionCards[].parameters` |
| **actions** | `items[].parameters` |
| **effets** | `items[].actions[].parameters`, `effectLinkParameters`, `conditionCards[].parameters` |
| **conditions** | `items[].actions[].parameters` (paramètres globaux des actions liées) |

## Compatibilité versions

| Version | Multi-valeurs | parameterDefinitions |
|---------|---------------|----------------------|
| ≤ 1.3 | Regroupées en `values[]` si plusieurs lignes en base | Absent |
| **1.4** | Idem + documenté | Présent avec `allowMultiple` |

Les lecteurs Unity doivent **ignorer les champs inconnus** et supporter l’absence de `parameterDefinitions` (fallback : détecter le multi via `values[]`).

## Champs par type de valeur

| valueType | Champ dans chaque entrée |
|-----------|--------------------------|
| STRING | `valueString` |
| NUMBER | `valueNumber` |
| ENUM | `enumOptionCode` |

Les autres champs sont `null`.

## Exemple minimal Unity-friendly

```json
{
  "exportVersion": "1.4",
  "exportDate": "2026-07-27T12:00:00.000Z",
  "parameterDefinitions": [
    {
      "code": "DAMAGE",
      "label": "Dégâts",
      "valueType": "NUMBER",
      "allowMultiple": true,
      "description": null
    }
  ],
  "items": [
    {
      "id": 1,
      "actionName": "Frapper",
      "parameters": [
        {
          "parameterDefinitionCode": "DAMAGE",
          "valueNumber": 2,
          "valueString": null,
          "enumOptionCode": null,
          "values": [
            { "valueNumber": 2, "valueString": null, "enumOptionCode": null },
            { "valueNumber": 4, "valueString": null, "enumOptionCode": null }
          ]
        }
      ]
    }
  ]
}
```

## Fichiers source (admin)

- Sérialisation : [`export-parameters.ts`](../src/app/shared/utils/export-parameters.ts)
- Tests : [`export-parameters.spec.ts`](../src/app/shared/utils/export-parameters.spec.ts)
- Export cartes : [`card-list.component.ts`](../src/app/features/cards/components/card-list/card-list.component.ts)
