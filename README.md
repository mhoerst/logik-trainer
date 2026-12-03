# Logik-Trainer

Eine Progressive Web App zur Vorbereitung auf den Master **Logic and Philosophy of Science** am MCMP (LMU München). Die Oberfläche ist deutsch, die App läuft offline und speichert alles nur lokal. Sie braucht weder Build-Schritt noch Abhängigkeiten.

**Live:** https://marius.hoerst.gitlab.io/logik-trainer/ (privates Projekt, nur nach Anmeldung bei GitLab erreichbar)

## Module

| Modul | Inhalt |
|---|---|
| Aussagenlogik | Wahrheitstafeln (mit Teilformeln), Klassifikation, NNF/KNF/DNF (vereinfacht und kanonisch), Klauselmenge, Shefferstrich-Übersetzung, DPLL mit Protokoll, Folgerung mit Gegenbelegung, Äquivalenz |
| Beweise (Fitch) | Editor für natürliches Schließen mit Live-Regelprüfer: Einführungs- und Beseitigungsregeln für ¬ ∧ ∨ → ↔ ⊥ ∀ ∃ =, dazu IP, X und die abgeleiteten Regeln MT, DS, ¬¬E, TND, DeM und QN (abschaltbar). Nebenbedingungen von ∀I und ∃E, Zugänglichkeit von Zeilen und Teilbeweisen, Umbenennung gebundener Variablen. Textformat zum Kopieren und Einfügen. |
| Prädikatenlogik | Gegenmodell-Baukasten (Bereich 1–5, Namen, 0- bis 3-stellige Prädikate, Identität) mit Live-Auswertung nach Tarski und automatischer Suche (mit Symmetriebrechung); Modell-Auswerter |
| Begriffsschrift | Übersetzung in Freges Grundzeichen (¬, →, ∀) und SVG-Darstellung mit Inhalts-, Urteils-, Verneinungs- und Bedingungsstrich sowie Höhlung. Rückübersetzung, Freges Axiome (1, 2, 8, 28, 31, 41, 52, 54, 58), Endlos-Übung in beide Richtungen |
| Metatheorie | Korrektheit, Vollständigkeit (Henkin), Kompaktheit, Löwenheim–Skolem, Entscheidbarkeit, Abgrenzung zu Gödel 1931, funktionale Vollständigkeit. **Korrektheits-Inspektor**: prüft für jede Beweiszeile semantisch, ob die offenen Annahmen sie implizieren (Δₖ ⊨ φₖ). |
| Aufgaben | 139 Aufgaben in drei Schwierigkeitsstufen (★ bis ★★★), alle automatisch geprüft und mit Musterlösung: 15 Wahrheitstafeln, 8 Normalformen, 9 Folgerungen, 35 aussagenlogische Beweise, 18 Quantorenbeweise, 8 Identitätsbeweise, 15 Gegenmodelle, 10 Formalisierungen, 9 Begriffsschrift-Aufgaben und 12 Fragen zur Metatheorie |

## Eingabe

`~ & | -> <-> # Ax Ex = !=` oder die Symbolleiste (¬ ∧ ∨ → ↔ ⊥ ∀ ∃ = ≠). Variablen sind u–z, Namen a–t. Ein Beweis wird im Textformat so geschrieben:

```
P→Q :PR
| P :AN
| Q :→E 1,2
P→Q :→I 2-3
```

## Entwicklung

```
npm test            # 50 Unit-Tests: Parser, Aussagen- und Prädikatenlogik, Regelprüfer (gültige und ungültige Beweise), alle Musterlösungen
npm run serve       # http://localhost:8080
PW_PATH=/tmp/pw/ node tests/e2e.mjs http://localhost:8080/   # 30 Browser-Checks (Playwright)
```

Die CI führt bei jedem Push auf `main` die Tests aus und veröffentlicht die App auf GitLab Pages.

## Quellen

* Regelsystem und Regelnamen nach P. D. Magnus und Tim Button, *forall x: Calgary* (CC BY 4.0).
* G. Frege, *Begriffsschrift* (1879), gemeinfrei.
* Aufgaben, Texte und Code sind für dieses Projekt neu geschrieben.
