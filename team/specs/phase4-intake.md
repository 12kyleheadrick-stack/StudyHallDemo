# Phase 4 implementation · First plan and topic quality

T-20261218-zhm8 · A-20261218-qsm2 · Thread 7 and intake. Kyle asked for the prototype and recommendations with extra attention to appropriate outputs from syllabus, document and link simulations.

- Integrate the reviewed compact new-plan form, optional settings, text/file/link entry, source comparison and return to Today after creation. Keep mandatory review and edit behavior. Use a default-off flag until the integrated version is reviewed.
- Check that Mitosis, Photosynthesis and Cell respiration all survive the original Biology.txt import. Simulate realistic weekly course schedules with administrative text, documents with structural cues, and HTML and document links with the local reader. Check exact expected concepts, omissions, extra or duplicate selections, source attribution and scheduled output after confirmation. Include negative controls and explicit ambiguity checks. Retain source labels for distinct objectives.
- Use synthetic data only, no outbound link requests in simulations. Keep product AI off, no spend, no service deployment or changes to stored data formats. No live accounts or changes to existing student plans.
- Measure the same inputs before and after. Run the full suite, mobile comparisons, team checks and independent QA. Prepare local review evidence. Do not enable the new interface or release saved-data changes without approval.

## Local comparison · December 18

Developer measurements on synthetic data for MB-15 and MB-16. The prior app is the unchanged app at 5eb380a. The comparison used the same inputs and allowed equivalents as tests/lib/phase4-cases.js and tests/phase4.e2e.js. The prior run assessed outputs without the new form controls. The integrated run also checks the comparison panel and dated activity order.

| Measure | Earlier app | Local preview |
| --- | ---: | ---: |
| Cases matching expected results | 11/30 | 30/30 |
| Expected concepts selected across cases | 56/87 | 87/87 |
| Extra selections including duplicates | 22 | 0 |
| First Start visible after build | 8/20 | 20/20 |

The initial 24 examples guided development. Five of six additional cases passed on the first try. A short statistics PDF exposed a heading-size issue. After fixing it, all six passed. All 30 now run as regression checks. They do not estimate accuracy on unseen classes. A single explicit outline or list keeps its order by default. Dates use plan settings. Mixed sources or a custom learning direction can change the order.

The local review folder StudyMeadow-Phase4-Review beside the checkout contains Integrated.html, evidence/before30.json, evidence/final.json, before/results.json and Integrated/results.json. Use the mobile command in team/mobile/BUGS.md to reproduce the preview measurements. Mobile checks cover Chromium and WebKit emulation only.
