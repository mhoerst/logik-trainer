// Aufgabensammlung. Alle Beweislösungen werden in den Tests mit dem Regelprüfer verifiziert,
// alle Gegenmodelle, Klassifikationen und Formalisierungen ebenfalls maschinell geprüft.
// Beweisformat: "| " pro Einrückungsebene, dann "Formel : Regel Verweise".

const proof = (id, level, premises, goal, solution, extra = {}) => ({ id, cat: extra.cat || 'nd-prop', type: 'proof', level, premises, goal, solution: solution.trim(), ...extra });

export const PROOFS_PROP = [
  proof('nd01', 1, ['P∧Q'], 'Q∧P', `
P∧Q :PR
P :∧E 1
Q :∧E 1
Q∧P :∧I 3,2`, { title: 'Kommutativität von ∧', hint: 'Zerlege die Konjunktion mit ∧E und setze sie umgekehrt mit ∧I wieder zusammen.' }),
  proof('nd02', 1, ['P→Q', 'Q→R'], 'P→R', `
P→Q :PR
Q→R :PR
| P :AN
| Q :→E 1,3
| R :→E 2,4
P→R :→I 3-5`, { title: 'Hypothetischer Syllogismus', hint: 'Um ein Konditional zu beweisen: nimm das Antezedens P an und leite R her (→I).' }),
  proof('nd03', 1, ['P'], 'Q→P', `
P :PR
| Q :AN
| P :R 1
Q→P :→I 2-3`, { title: 'Verum ex quolibet', hint: 'Nimm Q an und wiederhole P (R).' }),
  proof('nd04', 2, ['P→(Q→R)'], '(P∧Q)→R', `
P→(Q→R) :PR
| P∧Q :AN
| P :∧E 2
| Q :∧E 2
| Q→R :→E 1,3
| R :→E 5,4
(P∧Q)→R :→I 2-6`, { title: 'Importation' }),
  proof('nd05', 2, ['(P∧Q)→R'], 'P→(Q→R)', `
(P∧Q)→R :PR
| P :AN
| | Q :AN
| | P∧Q :∧I 2,3
| | R :→E 1,4
| Q→R :→I 3-5
P→(Q→R) :→I 2-6`, { title: 'Exportation', hint: 'Zwei verschachtelte Teilbeweise: erst P, dann Q annehmen.' }),
  proof('nd06', 1, ['P∨Q'], 'Q∨P', `
P∨Q :PR
| P :AN
| Q∨P :∨I 2
| Q :AN
| Q∨P :∨I 4
Q∨P :∨E 1,2-3,4-5`, { title: 'Kommutativität von ∨', hint: '∨E: Fallunterscheidung mit je einem Teilbeweis für P und für Q.' }),
  proof('nd07', 1, ['P→Q', '¬Q'], '¬P', `
P→Q :PR
¬Q :PR
| P :AN
| Q :→E 1,3
| ⊥ :¬E 4,2
¬P :¬I 3-5`, { title: 'Modus tollens aus Grundregeln', basicOnly: true, hint: 'Nimm P an und leite einen Widerspruch her (¬I).' }),
  proof('nd08', 1, ['P'], '¬¬P', `
P :PR
| ¬P :AN
| ⊥ :¬E 1,2
¬¬P :¬I 2-3`, { title: 'Doppelte Negation einführen', basicOnly: true }),
  proof('nd09', 1, ['¬¬P'], 'P', `
¬¬P :PR
| ¬P :AN
| ⊥ :¬E 2,1
P :IP 2-3`, { title: 'Doppelte Negation beseitigen', basicOnly: true, hint: 'Indirekter Beweis: nimm ¬P an.' }),
  proof('nd10', 2, ['P∨Q', '¬P'], 'Q', `
P∨Q :PR
¬P :PR
| P :AN
| ⊥ :¬E 3,2
| Q :X 4
| Q :AN
| Q :R 6
Q :∨E 1,3-5,6-7`, { title: 'Disjunktiver Syllogismus aus Grundregeln', basicOnly: true, hint: 'Im P-Fall hilft ex falso quodlibet (X).' }),
  proof('nd11', 1, [], 'P→P', `
| P :AN
| P :R 1
P→P :→I 1-2`, { title: 'Identitätsgesetz (Theorem)' }),
  proof('nd12', 3, [], 'P∨¬P', `
| ¬(P∨¬P) :AN
| | P :AN
| | P∨¬P :∨I 2
| | ⊥ :¬E 3,1
| ¬P :¬I 2-4
| P∨¬P :∨I 5
| ⊥ :¬E 6,1
P∨¬P :IP 1-7`, { title: 'Satz vom ausgeschlossenen Dritten', basicOnly: true, hint: 'Nimm ¬(P∨¬P) an; zeige erst ¬P, dann den Widerspruch.' }),
  proof('nd13', 1, [], '¬(P∧¬P)', `
| P∧¬P :AN
| P :∧E 1
| ¬P :∧E 1
| ⊥ :¬E 2,3
¬(P∧¬P) :¬I 1-4`, { title: 'Satz vom Widerspruch', basicOnly: true }),
  proof('nd14', 1, ['P↔Q'], 'Q↔P', `
P↔Q :PR
| Q :AN
| P :↔E 1,2
| P :AN
| Q :↔E 1,4
Q↔P :↔I 2-3,4-5`, { title: 'Symmetrie von ↔' }),
  proof('nd15', 2, ['P→Q'], '¬Q→¬P', `
P→Q :PR
| ¬Q :AN
| | P :AN
| | Q :→E 1,3
| | ⊥ :¬E 4,2
| ¬P :¬I 3-5
¬Q→¬P :→I 2-6`, { title: 'Kontraposition', basicOnly: true }),
  proof('nd16', 2, ['¬P∨Q'], 'P→Q', `
¬P∨Q :PR
| P :AN
| | ¬P :AN
| | ⊥ :¬E 2,3
| | Q :X 4
| | Q :AN
| | Q :R 6
| Q :∨E 1,3-5,6-7
P→Q :→I 2-8`, { title: 'Materiales Konditional I', basicOnly: true }),
  proof('nd17', 3, ['P→Q'], '¬P∨Q', `
P→Q :PR
| ¬(¬P∨Q) :AN
| | P :AN
| | Q :→E 1,3
| | ¬P∨Q :∨I 4
| | ⊥ :¬E 5,2
| ¬P :¬I 3-6
| ¬P∨Q :∨I 7
| ⊥ :¬E 8,2
¬P∨Q :IP 2-9`, { title: 'Materiales Konditional II (klassisch)', basicOnly: true, hint: 'Indirekt: nimm ¬(¬P∨Q) an.' }),
  proof('nd18', 2, ['¬(P∨Q)'], '¬P∧¬Q', `
¬(P∨Q) :PR
| P :AN
| P∨Q :∨I 2
| ⊥ :¬E 3,1
¬P :¬I 2-4
| Q :AN
| P∨Q :∨I 6
| ⊥ :¬E 7,1
¬Q :¬I 6-8
¬P∧¬Q :∧I 5,9`, { title: 'De Morgan I', basicOnly: true }),
  proof('nd19', 2, ['¬P∧¬Q'], '¬(P∨Q)', `
¬P∧¬Q :PR
¬P :∧E 1
¬Q :∧E 1
| P∨Q :AN
| | P :AN
| | ⊥ :¬E 5,2
| | Q :AN
| | ⊥ :¬E 7,3
| ⊥ :∨E 4,5-6,7-8
¬(P∨Q) :¬I 4-9`, { title: 'De Morgan II', basicOnly: true }),
  proof('nd20', 3, ['¬(P∧Q)'], '¬P∨¬Q', `
¬(P∧Q) :PR
| ¬(¬P∨¬Q) :AN
| | ¬P :AN
| | ¬P∨¬Q :∨I 3
| | ⊥ :¬E 4,2
| P :IP 3-5
| | ¬Q :AN
| | ¬P∨¬Q :∨I 7
| | ⊥ :¬E 8,2
| Q :IP 7-9
| P∧Q :∧I 6,10
| ⊥ :¬E 11,1
¬P∨¬Q :IP 2-12`, { title: 'De Morgan III (klassisch)', basicOnly: true, hint: 'Indirekt; zeige im Inneren P und Q jeweils indirekt.' }),
  proof('nd21', 2, ['P∧(Q∨R)'], '(P∧Q)∨(P∧R)', `
P∧(Q∨R) :PR
P :∧E 1
Q∨R :∧E 1
| Q :AN
| P∧Q :∧I 2,4
| (P∧Q)∨(P∧R) :∨I 5
| R :AN
| P∧R :∧I 2,7
| (P∧Q)∨(P∧R) :∨I 8
(P∧Q)∨(P∧R) :∨E 3,4-6,7-9`, { title: 'Distributivgesetz I' }),
  proof('nd22', 2, ['(P∧Q)∨(P∧R)'], 'P∧(Q∨R)', `
(P∧Q)∨(P∧R) :PR
| P∧Q :AN
| P :∧E 2
| Q :∧E 2
| Q∨R :∨I 4
| P∧(Q∨R) :∧I 3,5
| P∧R :AN
| P :∧E 7
| R :∧E 7
| Q∨R :∨I 9
| P∧(Q∨R) :∧I 8,10
P∧(Q∨R) :∨E 1,2-6,7-11`, { title: 'Distributivgesetz II' }),
  proof('nd23', 1, ['P→Q', 'P→R'], 'P→(Q∧R)', `
P→Q :PR
P→R :PR
| P :AN
| Q :→E 1,3
| R :→E 2,3
| Q∧R :∧I 4,5
P→(Q∧R) :→I 3-6`, { title: 'Konditional mit Konjunktion' }),
  proof('nd24', 2, ['P→R', 'Q→R'], '(P∨Q)→R', `
P→R :PR
Q→R :PR
| P∨Q :AN
| | P :AN
| | R :→E 1,4
| | Q :AN
| | R :→E 2,6
| R :∨E 3,4-5,6-7
(P∨Q)→R :→I 3-8`, { title: 'Fallunterscheidung' }),
  proof('nd25', 3, [], '((P→Q)→P)→P', `
| (P→Q)→P :AN
| | ¬P :AN
| | | P :AN
| | | ⊥ :¬E 3,2
| | | Q :X 4
| | P→Q :→I 3-5
| | P :→E 1,6
| | ⊥ :¬E 7,2
| P :IP 2-8
((P→Q)→P)→P :→I 1-9`, { title: 'Peirce’sches Gesetz', basicOnly: true, hint: 'Nur klassisch beweisbar. Nimm ¬P an und gewinne daraus P→Q.' }),
  proof('nd26', 2, ['P→(Q→R)'], 'Q→(P→R)', `
P→(Q→R) :PR
| Q :AN
| | P :AN
| | Q→R :→E 1,3
| | R :→E 4,2
| P→R :→I 3-5
Q→(P→R) :→I 2-6`, { title: 'Vertauschung der Antezedenzien' }),
  proof('nd27', 2, ['P↔Q', 'Q↔R'], 'P↔R', `
P↔Q :PR
Q↔R :PR
| P :AN
| Q :↔E 1,3
| R :↔E 2,4
| R :AN
| Q :↔E 2,6
| P :↔E 1,7
P↔R :↔I 3-5,6-8`, { title: 'Transitivität von ↔' }),
  proof('nd28', 1, ['(P→Q)∧(Q→P)'], 'P↔Q', `
(P→Q)∧(Q→P) :PR
P→Q :∧E 1
Q→P :∧E 1
| P :AN
| Q :→E 2,4
| Q :AN
| P :→E 3,6
P↔Q :↔I 4-5,6-7`, { title: 'Bikonditional aus zwei Konditionalen' }),
  proof('nd29', 2, ['¬P→P'], 'P', `
¬P→P :PR
| ¬P :AN
| P :→E 1,2
| ⊥ :¬E 3,2
P :IP 2-4`, { title: 'Consequentia mirabilis', basicOnly: true }),
  proof('nd30', 2, ['P∨Q', 'P→R', 'Q→S'], 'R∨S', `
P∨Q :PR
P→R :PR
Q→S :PR
| P :AN
| R :→E 2,4
| R∨S :∨I 5
| Q :AN
| S :→E 3,7
| R∨S :∨I 8
R∨S :∨E 1,4-6,7-9`, { title: 'Konstruktives Dilemma' }),
  proof('nd31', 1, ['P→Q', 'Q→R', '¬R'], '¬P', `
P→Q :PR
Q→R :PR
¬R :PR
¬Q :MT 2,3
¬P :MT 1,4`, { title: 'Kette mit Modus tollens (abgeleitete Regel)' }),
  proof('nd32', 1, ['(P∨Q)∧¬P', 'Q→R'], 'R', `
(P∨Q)∧¬P :PR
Q→R :PR
P∨Q :∧E 1
¬P :∧E 1
Q :DS 3,4
R :→E 2,5`, { title: 'Disjunktiver Syllogismus (abgeleitete Regel)' }),
  proof('nd33', 3, ['¬(P→Q)'], 'P∧¬Q', `
¬(P→Q) :PR
| ¬P :AN
| | P :AN
| | ⊥ :¬E 3,2
| | Q :X 4
| P→Q :→I 3-5
| ⊥ :¬E 6,1
P :IP 2-7
| Q :AN
| | P :AN
| | Q :R 9
| P→Q :→I 10-11
| ⊥ :¬E 12,1
¬Q :¬I 9-13
P∧¬Q :∧I 8,14`, { title: 'Negiertes Konditional', basicOnly: true }),
  proof('nd34', 1, ['P', '¬P'], 'Q', `
P :PR
¬P :PR
⊥ :¬E 1,2
Q :X 3`, { title: 'Ex contradictione quodlibet', basicOnly: true }),
  proof('nd35', 3, [], '(P→Q)∨(Q→P)', `
| Q :AN
| | P :AN
| | Q :R 1
| P→Q :→I 2-3
| (P→Q)∨(Q→P) :∨I 4
| ¬Q :AN
| | Q :AN
| | ⊥ :¬E 7,6
| | P :X 8
| Q→P :→I 7-9
| (P→Q)∨(Q→P) :∨I 10
(P→Q)∨(Q→P) :TND 1-5,6-11`, { title: 'Dummetts Formel (mit TND)', hint: 'Tertium non datur über Q.' }),
];

const qp = (id, level, premises, goal, sol, extra = {}) => proof(id, level, premises, goal, sol, { cat: 'nd-quant', ...extra });
export const PROOFS_QUANT = [
  qp('q01', 1, ['∀x(Fx→Gx)', 'Fa'], 'Ga', `
∀x(Fx→Gx) :PR
Fa :PR
Fa→Ga :∀E 1
Ga :→E 3,2`, { title: 'Sokrates-Schluss' }),
  qp('q02', 2, ['∀x(Fx→Gx)', '∀x(Gx→Hx)'], '∀x(Fx→Hx)', `
∀x(Fx→Gx) :PR
∀x(Gx→Hx) :PR
Fa→Ga :∀E 1
Ga→Ha :∀E 2
| Fa :AN
| Ga :→E 3,5
| Ha :→E 4,6
Fa→Ha :→I 5-7
∀x(Fx→Hx) :∀I 8`, { title: 'Barbara', hint: 'Instanziiere mit einem beliebigen Namen a; am Ende ∀I – a kommt in keiner Prämisse vor.' }),
  qp('q03', 1, ['∀x(Fx∧Gx)'], '∀xFx∧∀xGx', `
∀x(Fx∧Gx) :PR
Fa∧Ga :∀E 1
Fa :∧E 2
Ga :∧E 2
∀xFx :∀I 3
∀xGx :∀I 4
∀xFx∧∀xGx :∧I 5,6`, { title: '∀ verteilt über ∧' }),
  qp('q04', 1, ['Fa'], '∃xFx', `
Fa :PR
∃xFx :∃I 1`, { title: 'Existenzielle Generalisierung' }),
  qp('q05', 1, ['∀xFx'], '∃xFx', `
∀xFx :PR
Fa :∀E 1
∃xFx :∃I 2`, { title: 'Nichtleerer Bereich', hint: 'In der klassischen Logik ist der Gegenstandsbereich nie leer.' }),
  qp('q06', 2, ['∃x(Fx∧Gx)'], '∃xFx', `
∃x(Fx∧Gx) :PR
| Fa∧Ga :AN
| Fa :∧E 2
| ∃xFx :∃I 3
∃xFx :∃E 1,2-4`, { title: '∃-Beseitigung', hint: '∃E: Nimm eine Instanz mit neuem Namen an und leite die Konklusion her.' }),
  qp('q07', 2, ['∀x(Fx→Gx)', '∃xFx'], '∃xGx', `
∀x(Fx→Gx) :PR
∃xFx :PR
| Fa :AN
| Fa→Ga :∀E 1
| Ga :→E 4,3
| ∃xGx :∃I 5
∃xGx :∃E 2,3-6`, { title: 'Darii' }),
  qp('q08', 2, ['∃x∀yRxy'], '∀y∃xRxy', `
∃x∀yRxy :PR
| ∀yRay :AN
| Rab :∀E 2
| ∃xRxb :∃I 3
| ∀y∃xRxy :∀I 4
∀y∃xRxy :∃E 1,2-5`, { title: 'Quantorenvertauschung (∃∀ ⇒ ∀∃)', hint: 'Die Umkehrung gilt nicht – siehe Gegenmodell-Aufgaben.' }),
  qp('q09', 2, ['¬∃xFx'], '∀x¬Fx', `
¬∃xFx :PR
| Fa :AN
| ∃xFx :∃I 2
| ⊥ :¬E 3,1
¬Fa :¬I 2-4
∀x¬Fx :∀I 5`, { title: 'Quantorennegation I', basicOnly: true }),
  qp('q10', 2, ['∀x¬Fx'], '¬∃xFx', `
∀x¬Fx :PR
| ∃xFx :AN
| | Fa :AN
| | ¬Fa :∀E 1
| | ⊥ :¬E 3,4
| ⊥ :∃E 2,3-5
¬∃xFx :¬I 2-6`, { title: 'Quantorennegation II', basicOnly: true }),
  qp('q11', 3, ['¬∀xFx'], '∃x¬Fx', `
¬∀xFx :PR
| ¬∃x¬Fx :AN
| | ¬Fa :AN
| | ∃x¬Fx :∃I 3
| | ⊥ :¬E 4,2
| Fa :IP 3-5
| ∀xFx :∀I 6
| ⊥ :¬E 7,1
∃x¬Fx :IP 2-8`, { title: 'Quantorennegation III (klassisch)', basicOnly: true, hint: 'Doppelt indirekt; ∀I ist erlaubt, weil a in keiner offenen Annahme steht.' }),
  qp('q12', 2, ['∃x¬Fx'], '¬∀xFx', `
∃x¬Fx :PR
| ∀xFx :AN
| | ¬Fa :AN
| | Fa :∀E 2
| | ⊥ :¬E 4,3
| ⊥ :∃E 1,3-5
¬∀xFx :¬I 2-6`, { title: 'Quantorennegation IV', basicOnly: true }),
  qp('q13', 2, ['∀x(Fx→Gx)'], '∀xFx→∀xGx', `
∀x(Fx→Gx) :PR
| ∀xFx :AN
| Fa :∀E 2
| Fa→Ga :∀E 1
| Ga :→E 4,3
| ∀xGx :∀I 5
∀xFx→∀xGx :→I 2-6`, { title: '∀ und Konditional' }),
  qp('q14', 3, ['∃x(Fx∨Gx)'], '∃xFx∨∃xGx', `
∃x(Fx∨Gx) :PR
| Fa∨Ga :AN
| | Fa :AN
| | ∃xFx :∃I 3
| | ∃xFx∨∃xGx :∨I 4
| | Ga :AN
| | ∃xGx :∃I 6
| | ∃xFx∨∃xGx :∨I 7
| ∃xFx∨∃xGx :∨E 2,3-5,6-8
∃xFx∨∃xGx :∃E 1,2-9`, { title: '∃ verteilt über ∨' }),
  qp('q15', 2, ['∀x∀yRxy'], '∀y∀xRxy', `
∀x∀yRxy :PR
∀yRay :∀E 1
Rab :∀E 2
∀xRxb :∀I 3
∀y∀xRxy :∀I 4`, { title: 'Vertauschung gleicher Quantoren' }),
  qp('q16', 2, ['P→∀xFx'], '∀x(P→Fx)', `
P→∀xFx :PR
| P :AN
| ∀xFx :→E 1,2
| Fa :∀E 3
P→Fa :→I 2-4
∀x(P→Fx) :∀I 5`, { title: 'Quantor ins Konsequens schieben' }),
  qp('q17', 2, ['∀x(Fx→P)', '∃xFx'], 'P', `
∀x(Fx→P) :PR
∃xFx :PR
| Fa :AN
| Fa→P :∀E 1
| P :→E 4,3
P :∃E 2,3-5`, { title: 'Quantor aus dem Antezedens' }),
  qp('q18', 3, ['¬∃x(Fx∧¬Gx)'], '∀x(Fx→Gx)', `
¬∃x(Fx∧¬Gx) :PR
∀x¬(Fx∧¬Gx) :QN 1
¬(Fa∧¬Ga) :∀E 2
| Fa :AN
| | ¬Ga :AN
| | Fa∧¬Ga :∧I 4,5
| | ⊥ :¬E 6,3
| Ga :IP 5-7
Fa→Ga :→I 4-8
∀x(Fx→Gx) :∀I 9`, { title: '„Kein F ist nicht-G“ (mit QN)' }),
  qp('i01', 1, ['a=b', 'Fa'], 'Fb', `
a=b :PR
Fa :PR
Fb :=E 1,2`, { cat: 'nd-ident', title: 'Leibniz-Gesetz' }),
  qp('i02', 2, ['a=b'], 'b=a', `
a=b :PR
a=a :=I
b=a :=E 1,2`, { cat: 'nd-ident', title: 'Symmetrie der Identität', hint: 'Starte mit a=a (=I) und ersetze das erste a.' }),
  qp('i03', 2, ['a=b', 'b=c'], 'a=c', `
a=b :PR
b=c :PR
a=c :=E 2,1`, { cat: 'nd-ident', title: 'Transitivität der Identität' }),
  qp('i04', 1, [], '∀x(x=x)', `
a=a :=I
∀x(x=x) :∀I 1`, { cat: 'nd-ident', title: 'Reflexivität (Theorem)' }),
  qp('i05', 2, ['Fa', '¬Fb'], 'a≠b', `
Fa :PR
¬Fb :PR
| a=b :AN
| Fb :=E 3,1
| ⊥ :¬E 4,2
a≠b :¬I 3-5`, { cat: 'nd-ident', title: 'Ununterscheidbarkeit des Identischen (kontraponiert)' }),
  qp('i06', 1, ['∀x(x=a→Fx)'], 'Fa', `
∀x(x=a→Fx) :PR
a=a→Fa :∀E 1
a=a :=I
Fa :→E 2,3`, { cat: 'nd-ident', title: 'Identität instanziieren' }),
  qp('i07', 2, ['Fa'], '∀x(x=a→Fx)', `
Fa :PR
| b=a :AN
| Fb :=E 2,1
b=a→Fb :→I 2-3
∀x(x=a→Fx) :∀I 4`, { cat: 'nd-ident', title: 'Singuläre Aussage als Allaussage' }),
  qp('i08', 3, ['∃x(x=a∧Fx)'], 'Fa', `
∃x(x=a∧Fx) :PR
| b=a∧Fb :AN
| b=a :∧E 2
| Fb :∧E 2
| Fa :=E 3,4
Fa :∃E 1,2-5`, { cat: 'nd-ident', title: 'Russell-artige Kennzeichnung (Teil)' }),
];

const cls = (id, level, formula) => ({ id, cat: 'prop-tt', type: 'classify', level, formula, title: 'Tautologie, Kontradiktion oder kontingent?' });
export const CLASSIFY = [
  cls('tt01', 1, 'P∨¬P'), cls('tt02', 1, 'P∧¬P'), cls('tt03', 1, 'P→Q'), cls('tt04', 1, '(P→Q)→(¬Q→¬P)'),
  cls('tt05', 2, '((P→Q)→P)→P'), cls('tt06', 1, '(P→Q)∧P∧¬Q'), cls('tt07', 1, '(P∨Q)→(P∧Q)'), cls('tt08', 2, '¬(P↔¬P)'),
  cls('tt09', 2, '(P→(Q→R))↔((P∧Q)→R)'), cls('tt10', 2, '(P↔Q)↔(¬P↔¬Q)'), cls('tt11', 2, '(P→Q)∨(Q→P)'), cls('tt12', 2, '¬(P→Q)∧¬P'),
  cls('tt13', 1, '(P∧Q)∨(¬P∧¬Q)'), cls('tt14', 2, '(P→Q)→(P→R)'), cls('tt15', 3, '((P∨Q)∧(P→R)∧(Q→R))→R'),
];

const nf = (id, level, formula, target) => ({ id, cat: 'prop-nf', type: 'nf', level, formula, target, title: `Bringe in ${target}` });
export const NORMALFORMS = [
  nf('nf01', 1, 'P↔Q', 'KNF'), nf('nf02', 1, 'P↔Q', 'DNF'), nf('nf03', 2, '¬(P∧(Q∨¬R))', 'KNF'), nf('nf04', 2, '(P→Q)→R', 'DNF'),
  nf('nf05', 2, '(P∧Q)∨(R∧S)', 'KNF'), nf('nf06', 3, '¬(P→Q)∨(Q∧R)', 'KNF'), nf('nf07', 2, '(P∨Q)∧(¬P∨R)', 'DNF'), nf('nf08', 3, 'P→(Q↔R)', 'KNF'),
];

const arg = (id, level, premises, conclusion) => ({ id, cat: 'prop-sat', type: 'valid-prop', level, premises, conclusion, title: 'Gültig? (falls nicht: Gegenbelegung angeben)' });
export const PROP_ARGS = [
  arg('va01', 1, ['P→Q', 'Q'], 'P'), arg('va02', 1, ['P→Q', '¬P'], '¬Q'), arg('va03', 1, ['P∨Q', '¬P'], 'Q'),
  arg('va04', 1, ['P→Q', 'Q→R'], 'P→R'), arg('va05', 3, ['(P∧Q)→R'], '(P→R)∨(Q→R)'), arg('va06', 2, ['P→(Q∨R)'], '(P→Q)∨(P→R)'),
  arg('va07', 2, ['(P→Q)→R'], 'P→(Q→R)'), arg('va08', 2, ['P↔Q', 'Q↔R'], '¬(P↔R)'), arg('va09', 1, ['¬(P∧Q)'], '¬P∧¬Q'),
];

const cm = (id, level, premises, conclusion, title) => ({ id, cat: 'fol-cm', type: 'countermodel', level, premises, conclusion, title: title || 'Konstruiere ein Gegenmodell' });
export const COUNTERMODELS = [
  cm('cm01', 1, ['∀x(Fx→Gx)', 'Ga'], 'Fa', 'Bejahung des Konsequens'),
  cm('cm02', 1, ['∃xFx', '∃xGx'], '∃x(Fx∧Gx)'),
  cm('cm03', 2, ['∀x∃yRxy'], '∃y∀xRxy', 'Quantorenvertauschung (∀∃ ⇏ ∃∀)'),
  cm('cm04', 1, ['∃xFx'], '∀xFx'),
  cm('cm05', 2, ['∀x(Fx∨Gx)'], '∀xFx∨∀xGx'),
  cm('cm06', 1, ['∀x(Fx→Gx)'], '∀x(Gx→Fx)', 'Konversion'),
  cm('cm07', 1, ['¬∀xFx'], '∀x¬Fx'),
  cm('cm08', 2, ['∃x(Fx→Gx)', 'Fa'], 'Ga'),
  cm('cm09', 2, ['∀xRxx'], '∀x∀yRxy'),
  cm('cm10', 2, ['∀x∀y(Rxy→Ryx)'], '∀xRxx', 'Symmetrie ⇏ Reflexivität'),
  cm('cm11', 3, ['∀x∀y∀z((Rxy∧Ryz)→Rxz)', '∀x∀y(Rxy→Ryx)'], '∀xRxx', 'Der „Beweis“ der Reflexivität aus Symmetrie und Transitivität'),
  cm('cm12', 1, ['∀x(Fx→Gx)', '¬Fa'], '¬Ga', 'Verneinung des Antezedens'),
  cm('cm13', 2, ['∃x(Fx∧Gx)', '∃x(Gx∧Hx)'], '∃x(Fx∧Hx)'),
  cm('cm14', 2, ['∀x∃yRxy'], '∃xRxx'),
  cm('cm15', 2, ['Fa', 'a≠b'], '¬Fb', 'Identität und Prädikate'),
];

const fz = (id, level, text, legend, solution) => ({ id, cat: 'fol-form', type: 'formalize', level, text, legend, solution, title: 'Formalisiere in der Prädikatenlogik' });
export const FORMALIZE = [
  fz('fo01', 1, 'Alle Philosophen sind sterblich.', 'Px: x ist Philosoph; Sx: x ist sterblich', '∀x(Px→Sx)'),
  fz('fo02', 1, 'Einige Logiker sind keine Philosophen.', 'Lx: x ist Logiker; Px: x ist Philosoph', '∃x(Lx∧¬Px)'),
  fz('fo03', 1, 'Kein Philosoph ist ein Sophist.', 'Px: x ist Philosoph; Sx: x ist Sophist', '¬∃x(Px∧Sx)'),
  fz('fo04', 2, 'Jeder liebt jemanden.', 'Lxy: x liebt y', '∀x∃yLxy'),
  fz('fo05', 2, 'Es gibt jemanden, den alle lieben.', 'Lxy: x liebt y', '∃y∀xLxy'),
  fz('fo06', 2, 'Nur Mitglieder haben Zutritt.', 'Mx: x ist Mitglied; Zx: x hat Zutritt', '∀x(Zx→Mx)'),
  fz('fo07', 2, 'Frege bewundert jeden, der Russell nicht bewundert.', 'Bxy: x bewundert y; f: Frege; r: Russell', '∀x(¬Bxr→Bfx)'),
  fz('fo08', 3, 'Es gibt genau einen Gott.', 'Gx: x ist ein Gott', '∃x(Gx∧∀y(Gy→y=x))'),
  fz('fo09', 2, 'Es gibt mindestens zwei Logiker.', 'Lx: x ist Logiker', '∃x∃y(Lx∧Ly∧x≠y)'),
  fz('fo10', 3, 'Niemand rasiert genau diejenigen, die sich nicht selbst rasieren.', 'Rxy: x rasiert y', '¬∃x∀y(Rxy↔¬Ryy)'),
];

export const FREGE = [
  { id: 'fr01', cat: 'frege', type: 'frege-read', level: 1, formula: 'A→B', title: 'Lies die Begriffsschrift: moderne Formel?' },
  { id: 'fr02', cat: 'frege', type: 'frege-read', level: 1, formula: '¬A→B', title: 'Lies die Begriffsschrift: moderne Formel?' },
  { id: 'fr03', cat: 'frege', type: 'frege-read', level: 2, formula: '¬(A→¬B)', title: 'Lies die Begriffsschrift: moderne Formel?' },
  { id: 'fr04', cat: 'frege', type: 'frege-read', level: 2, formula: 'A→(B→A)', title: 'Freges Axiom 1 lesen' },
  { id: 'fr05', cat: 'frege', type: 'frege-read', level: 3, formula: '∀x(Fx→Gx)', title: 'Höhlung lesen' },
  { id: 'fr06', cat: 'frege', type: 'frege-prim', level: 1, formula: 'A∨B', title: 'Nur mit Freges Grundzeichen (¬, →) ausdrücken' },
  { id: 'fr07', cat: 'frege', type: 'frege-prim', level: 2, formula: 'A∧B', title: 'Nur mit Freges Grundzeichen (¬, →) ausdrücken' },
  { id: 'fr08', cat: 'frege', type: 'frege-prim', level: 2, formula: '∃xFx', title: 'Nur mit ¬, → und ∀ ausdrücken' },
  { id: 'fr09', cat: 'frege', type: 'frege-prim', level: 3, formula: 'A↔B', title: 'Nur mit Freges Grundzeichen (¬, →) ausdrücken' },
];

const mc = (id, level, question, options, correct, explanation) => ({ id, cat: 'meta', type: 'mc', level, title: 'Metatheorie', question, options, correct, explanation });
export const META = [
  mc('mt01', 1, 'Was besagt die Korrektheit (soundness) eines Kalküls?', ['Wenn Γ ⊢ φ, dann Γ ⊨ φ', 'Wenn Γ ⊨ φ, dann Γ ⊢ φ', 'Jede Formel ist entweder beweisbar oder widerlegbar', 'Der Kalkül ist entscheidbar'], 0, 'Korrektheit: Alles Beweisbare ist auch semantisch gültig – die Regeln erhalten Wahrheit. Die Umkehrung ist die Vollständigkeit.'),
  mc('mt02', 1, 'Was besagt die (semantische) Vollständigkeit?', ['Jede wahre arithmetische Aussage ist beweisbar', 'Wenn Γ ⊨ φ, dann Γ ⊢ φ', 'Für jede Formel φ gilt ⊢ φ oder ⊢ ¬φ', 'Wenn Γ ⊢ φ, dann Γ ⊨ φ'], 1, 'Vollständigkeit (Gödel 1929 für PL1): jede logische Folgerung ist herleitbar. Nicht verwechseln mit der Negationsvollständigkeit einer Theorie (Option 3), die Gödels Unvollständigkeitssatz für die Arithmetik widerlegt.'),
  mc('mt03', 2, 'Wie beweist man die Korrektheit des Fitch-Kalküls typischerweise?', ['Durch Induktion über die Länge des Beweises: jede Regel erhält die Folgerungsbeziehung aus den offenen Annahmen', 'Durch Konstruktion eines Henkin-Modells', 'Durch Diagonalisierung', 'Durch das Kompaktheitstheorem'], 0, 'Man zeigt für jede Zeile: Die zu dieser Zeile offenen Annahmen implizieren semantisch die Formel der Zeile. Das ist eine Induktion über die Zeilennummer, mit einem Fall pro Regel.'),
  mc('mt04', 2, 'Welche Idee steckt im Henkin-Beweis der Vollständigkeit?', ['Jede konsistente Menge wird zu einer maximal konsistenten Menge mit Zeugen erweitert, aus der man ein Modell abliest', 'Man zählt alle Beweise auf und prüft, ob einer passt', 'Man zeigt, dass jede Tautologie ein Axiom ist', 'Man reduziert PL1 auf die Aussagenlogik'], 0, 'Lindenbaum-Lemma + Henkin-Zeugen (für jedes ∃xφ ein Name c mit φ(c)); das Termmodell erfüllt dann genau die Formeln der Menge. Konsistent ⇒ erfüllbar ist äquivalent zu ⊨ ⇒ ⊢.'),
  mc('mt05', 2, 'Kompaktheitssatz: Eine Menge Γ von PL1-Sätzen ist erfüllbar genau dann, wenn …', ['… jede endliche Teilmenge von Γ erfüllbar ist', '… Γ endlich ist', '… Γ eine Tautologie enthält', '… Γ entscheidbar ist'], 0, 'Folgt direkt aus Vollständigkeit und Korrektheit, da Beweise endlich sind. Anwendung: Es gibt Nichtstandardmodelle der Arithmetik.'),
  mc('mt06', 2, 'Welche Aussage über Entscheidbarkeit ist richtig?', ['Aussagenlogische Gültigkeit ist entscheidbar, prädikatenlogische (PL1) nur semi-entscheidbar', 'Beide sind unentscheidbar', 'Beide sind entscheidbar', 'PL1 ist entscheidbar, Aussagenlogik nicht'], 0, 'Wahrheitstafeln entscheiden die Aussagenlogik. Church und Turing (1936): Die Gültigkeit in PL1 ist unentscheidbar, aber die gültigen Formeln sind aufzählbar (Vollständigkeitssatz). Deshalb sucht der Gegenmodell-Baukasten nur bis zu einer festen Größe.'),
  mc('mt07', 3, 'Löwenheim–Skolem (abwärts): Hat eine abzählbare Menge von PL1-Sätzen ein unendliches Modell, so …', ['… hat sie ein abzählbares Modell', '… hat sie nur endliche Modelle', '… ist sie inkonsistent', '… hat sie genau ein Modell'], 0, 'Daraus ergibt sich Skolems Paradox: Die Mengenlehre (ZFC), in der es überabzählbare Mengen „gibt“, hat ein abzählbares Modell. Überabzählbarkeit ist eben relativ zum Modell.'),
  mc('mt08', 1, 'Das Deduktionstheorem besagt:', ['Γ ∪ {φ} ⊢ ψ genau dann, wenn Γ ⊢ φ → ψ', 'Γ ⊢ φ genau dann, wenn Γ ⊨ φ', 'Aus ⊢ φ folgt ⊢ ∀xφ', 'φ ⊢ ψ und ψ ⊢ φ'], 0, 'Im Fitch-Kalkül ist das gerade die Regel →I: Annahme φ öffnen, ψ herleiten, Annahme entlasten.'),
  mc('mt09', 2, 'Welche Junktorenmenge ist NICHT funktional vollständig?', ['{∧, ∨}', '{¬, ∧}', '{¬, →}', '{↑} (Shefferstrich)'], 0, '{∧, ∨} kann keine Funktion ausdrücken, die bei „alles wahr“ den Wert F liefert, etwa ¬P, denn alle ∧/∨-Formeln sind monoton. Freges {¬, →} ist vollständig, ebenso der Shefferstrich allein.'),
  mc('mt10', 3, 'Wie verhalten sich Gödels Vollständigkeitssatz (1929) und sein erster Unvollständigkeitssatz (1931)?', ['Kein Widerspruch: Der erste betrifft die Logik (⊨ ⇒ ⊢), der zweite die Negationsvollständigkeit hinreichend starker rekursiv axiomatisierter Theorien', 'Der zweite widerlegt den ersten', 'Beide sagen dasselbe', 'Der erste gilt nur für die Aussagenlogik'], 0, 'Der Unvollständigkeitssatz: Es gibt einen Satz G, für den weder PA ⊢ G noch PA ⊢ ¬G gilt. Wegen der Vollständigkeit heißt das, dass G in manchen Modellen von PA wahr und in anderen falsch ist.'),
  mc('mt11', 2, 'Warum darf bei ∀I der Name c nicht in einer offenen Annahme vorkommen?', ['Sonst wäre c nicht beliebig: Man hätte nur etwas über das spezielle c gezeigt, und die Regel wäre nicht korrekt', 'Weil Namen nie in Annahmen stehen dürfen', 'Aus rein syntaktischen Gründen, ohne semantische Bedeutung', 'Damit der Beweis kürzer wird'], 0, 'Beispiel: Aus der Annahme Fa würde sonst ∀xFx folgen, und dann wäre Fa → ∀xFx beweisbar. Ein Modell mit Fa wahr und Fb falsch widerlegt das. Die Einschränkung ist genau das, was der Korrektheitsbeweis für ∀I braucht.'),
  mc('mt12', 3, 'Was zeigt Freges Begriffsschrift (1879) im Rückblick NICHT?', ['Eine vollständige Axiomatisierung der Arithmetik ohne Widerspruch', 'Die erste Quantorenlogik mit Variablenbindung', 'Ein formales System mit Schlussregel Modus ponens', 'Die Analyse von Sätzen als Funktion und Argument statt Subjekt und Prädikat'], 0, 'Die Begriffsschrift ist Freges (konsistente) Logik zweiter Stufe. Erst in den „Grundgesetzen“ (1893/1903) kommt das Grundgesetz V hinzu, das Russell 1902 als widersprüchlich erwies (Russells Antinomie).'),
];

export const EXERCISES = [...CLASSIFY, ...NORMALFORMS, ...PROP_ARGS, ...PROOFS_PROP, ...PROOFS_QUANT, ...COUNTERMODELS, ...FORMALIZE, ...FREGE, ...META];

export const CATEGORIES = {
  'prop-tt': 'Wahrheitstafeln',
  'prop-nf': 'Normalformen',
  'prop-sat': 'Folgerung & Erfüllbarkeit',
  'nd-prop': 'Natürliches Schließen: Aussagenlogik',
  'nd-quant': 'Natürliches Schließen: Quantoren',
  'nd-ident': 'Natürliches Schließen: Identität',
  'fol-cm': 'Gegenmodelle',
  'fol-form': 'Formalisierung',
  frege: 'Begriffsschrift',
  meta: 'Metatheorie',
};
