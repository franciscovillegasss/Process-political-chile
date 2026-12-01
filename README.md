# Proceso Político Chile

Simulador de carrera política, campañas, elecciones y gestión pública.

[Jugar en la web](https://franciscovillegasss.github.io/Process-political-chile/). La versión pública se compila y publica desde `main` tras superar las pruebas. Las partidas se guardan en el navegador; usa exportar/importar para moverlas entre dispositivos o desde la versión local.

`npm ci` instala el proyecto. `npm run dev` abre la versión local en el puerto 3000.

## Perfil de referencia RM

Selecciona **RM · 52 comunas y seis cargos** al crear una partida. El perfil clásico conserva Valparaíso, Presidencia y los guardados existentes. La referencia territorial usa las magnitudes de 2024 para concejos y CORE, 2025 para diputaciones y 2021 para la renovación senatorial de la RM. El reloj semanal y los candidatos son simulados.

En **Cargo → Situación del cargo**, escoge una obra municipal. En **Lobby**, negocia con bancadas cuyos apoyos tienen costos y plazos distintos. Un rechazo conserva el saldo. Después de un acuerdo, Alcaldía compromete los recursos en el turno siguiente. El concejal puede solicitar un informe desde la pantalla de gestión. El circuito municipal conserva sus expedientes y concesiones. Los cargos regionales y parlamentarios también cuentan con tramitación simulada propia, con mayorías por bancada y cámara revisora en las leyes nacionales.

**Agenda semanal** permite delegar trabajo territorial o puerta a puerta con costo de horas. Se detiene en hitos sensibles. El menú **Recuperar copia** permite abrir el último punto de control RM o un respaldo manual válido sin sobreescribir la ranura principal.

[Documentación electoral 2024 de Servel](https://www.servel.cl/biblioteca-de-documentos/procesos-electorales/elecciones-2024/documentos-elecciones-2024/documentacion-elecciones-2024/) · [Territorios electorales](https://www.servel.cl/sistema-electoral/territorios-electorales/) · [Ley Orgánica de Municipalidades](https://www.bcn.cl/leychile/navegar?idNorma=251693)

## Campaña, escrutinio y despacho

La guía de creación explica PP, apoyo, reconocimiento y costos de campaña. Una candidatura recibe un aporte simulado por semana según el cargo. Marketing, cabildos, encuestas y reclutamiento recurren primero al saldo electoral. El excedente se cubre con la tesorería general. El aporte termina al cerrar la elección.

En Marketing puedes financiar radio, video y difusión de tus ejes. Políticas separa el programa amplio de las tres prioridades. Reordenar una propuesta existente cuesta 4 horas. Adoptar una convicción nueva durante campaña consume PP y afecta confianza. El programa inicial se completa con posiciones afines y puedes editarlo. Los proyectos pueden desarrollar cualquier propuesta del programa.

Los turnos electorales abren un conteo televisivo de 60 segundos con pausas y opción de adelantar. En Políticos puedes consultar el Ejecutivo de la partida y cambiar la comuna. El directorio conserva autoridades ficticias, carreras, relaciones y resultados del escenario entre elecciones. Cargo ofrece fiscalización, vínculos territoriales, preparación de expedientes y supervisión. Las gestiones tienen límites y las audiencias dejan de generar aprobación automática.

## Gestión, presupuesto y compromisos

Cargo permite presentar, negociar, votar, retirar y ejecutar proyectos. Las concesiones modifican costo, plazo y alcance. Diputaciones, senadurías y Presidencia requieren ambas cámaras. Los ejecutivos inician la ejecución y los órganos deliberantes autorizan recursos que el Ejecutivo ejecuta en el turno siguiente. Los expedientes antiguos conservan su recorrido.

El escenario utiliza $12.000.000 de saldo público inicial y asignaciones anuales de hasta $6.000.000, con techo de $12.000.000. Cada servicio temporal cuesta $1.000.000 y entrega cobertura durante doce semanas. Los proyectos autorizados reservan sus fondos y los terminados generan mantenimiento trimestral. Los montos y los trámites son una abstracción de juego. La cobertura territorial y los efectos nacionales aparecen en las necesidades y métricas. Los compromisos se adaptan al ámbito del cargo, se registran al iniciar el mandato y su cumplimiento afecta campañas posteriores durante ocho años.

Encuestas ofrece tres tamaños de muestra con precio y margen distintos. La muestra queda guardada. Toda la brigada puede movilizarse, con rendimiento gradual y beneficio de la capacitación. Los empates detienen el avance para confirmar un recuento con desempate simulado persistente. El escrutinio conserva los votos finales y sus parciales son independientes del orden de las candidaturas.

## Mundo político, acontecimientos y legado

Las autoridades de las comunas, regiones, distritos y Presidencia disputan elecciones y mantienen un historial. Los retiros renuevan generaciones. El directorio permite reuniones y respaldos con recursos generales. Los rivales inscritos conservan identidad, recursos y estrategia, y actúan por semana. Los votos se distribuyen entre un electorado finito sintético. El perfil territorial disponible sigue centrado en RM y Valparaíso. Los conteos nacionales y las autoridades son abstracciones del escenario, con mesas simuladas y resultados de otras contiendas.

Los gobiernos ajenos también ejecutan servicios con un presupuesto trimestral. La agenda responde a necesidades, economía y crisis, con cambios graduales de los grupos electorales. Los acontecimientos y debates ofrecen opciones con costos y consecuencias. Expiran si no respondes. La delegación permite fijar gasto máximo, reserva mínima y pausa ante acontecimientos. Los sondeos muestran tendencias y las métricas conservan 104 cortes.

Perfil contiene trabajo interno, facciones y coaliciones por tema. La primaria decide un respaldo adicional de $150.000 electorales semanales y conserva la posibilidad de competir con recursos propios. Las coaliciones incorporan concesiones a proyectos del tema acordado. Un aliado que gana aumenta tu influencia. Las relaciones personales pueden ampliar el apoyo a propuestas moderadamente distantes y favorecer la recepción electoral.

La sucesión permite elegir dirigente territorial, perfil técnico u organizador, con una vista previa de atributos, fondos, brigada y vínculos heredados. Los objetivos de carrera son opcionales y premian una vez por personaje. El historial de figuras y resultados del mundo está acotado para conservar partidas largas.

## Controles, actividades y participación

Los controles no disponibles muestran el requisito junto al botón y lo asocian para lectores de pantalla. El indicador electoral abre el calendario con los plazos. La guía «¿Qué puedo hacer ahora?» propone pasos según la situación. Actividades separa entrevistas y difusión personal (reconocimiento), escucha (PP y confianza), asambleas y participación (motivación), y formación (oratoria). Cada formato tiene un límite semanal; formación se repite cada cuatro semanas.

El escenario parte con voto voluntario. Las nuevas candidaturas diferencian el electorado potencial de los votos emitidos. La motivación modifica la participación y la probabilidad de que tus simpatizantes voten, con un efecto menor bajo voto obligatorio. Se desgasta 0,75 puntos semanales. Las primeras vueltas antiguas en curso con electorado finito adoptan este modelo al cargarse. Los resultados, recuentos y segundas vueltas antiguas conservan su conteo; en estas últimas, la motivación nueva espera a la siguiente inscripción. Los cambios de régimen requieren una reforma presidencial aprobada en ambas cámaras y ejecutada; también afectan el comportamiento de las elecciones del mundo simulado.

Los cargos depositan una asignación semanal de juego en una reserva exclusiva de campaña. Se usa después del aporte de la candidatura y antes de recurrir a la tesorería. No financia personal, fundación de partidos ni gestión pública. Se conserva al dejar el cargo, tiene un techo de $50.000.000 y la sucesión transmite la proporción de recursos indicada en la vista previa. No reproduce sueldos reales.

| Cargo | Asignación semanal de juego |
|---|---:|
| Concejal | $300.000 |
| Alcaldía | $600.000 |
| CORE | $400.000 |
| Diputación | $750.000 |
| Gobernación | $850.000 |
| Senaduría | $900.000 |
| Presidencia | $1.200.000 |

En Perfil puedes iniciar un único partido por partida, desde Independiente o separándote de otra organización. Presentarlo consume 16 h, $500.000 y 8 PP, rompe el pacto y las coaliciones y reduce influencia. Luego reúne 150 adherentes, tres redes y 25 de reconocimiento para constituirlo por 12 h, $500.000 y 5 PP. Es un trámite de juego. La nueva organización compite con lista propia, sin aporte de primaria y con desventaja organizativa hasta alcanzar 600 adherentes. La afiliación de una candidatura inscrita se conserva hasta terminar la contienda.

## País en Directo y frecuencia de noticias

Los hitos importantes tienen una edición de noticiero con Clara Fuentes, titular, explicación y consecuencias para la partida. Las elecciones de tu candidatura mantienen el escrutinio de 60 segundos, ahora con conducción; las elecciones sin candidatura, las leyes ejecutadas y los acontecimientos usan boletines. La información simultánea se agrupa en una edición. Puedes desactivar las aperturas automáticas en Noticias y volver a abrir boletines desde Noticiero. Cerrar el cuadro no gasta horas ni avanza semanas. Cargar otra partida cierra la emisión anterior.

Los incidentes ya no aparecen cada trimestre: tienen un 3 % de probabilidad por semana elegible, con doce semanas mínimas de separación y un solo acontecimiento activo. La semilla y la semana evaluada se guardan para evitar repetir o volver a sortear una semana al cargar. Elecciones y debates mantienen su calendario; las leyes se anuncian por su ejecución, sin una tirada aleatoria. Los registros del noticiero se acotan a seis pendientes y 32 noticias vistas.

El aporte de una candidatura depende del cargo al que postulas, se muestra antes de inscribirte y se distingue de la reserva que genera el cargo que ocupas:

| Postulación | Aporte electoral semanal base |
|---|---:|
| Concejal | $350.000 |
| CORE | $450.000 |
| Alcaldía | $500.000 |
| Diputación | $650.000 |
| Gobernación | $750.000 |
| Senaduría | $850.000 |
| Presidencia | $1.000.000 |

El eventual respaldo de un partido establecido añade $150.000 a estos montos. Los abonos no se duplican por pulsar un botón o recargar y terminan al cerrar la contienda.

## Agenda de campaña, dinero visible y memoria electoral

El resumen muestra el total disponible para campaña: cuenta electoral, reserva por cargo y tesorería general. Los ahorros personales se muestran aparte en Finanzas. La cabecera conserva el saldo de la cuenta electoral y Finanzas registra cada aporte y cada débito. El aporte de Alcaldía es $500.000 al inscribirte y por cada nueva semana con candidatura activa; el escrutinio cierra esa cuenta. Si la programación gasta el abono, ambos movimientos quedan visibles. El registro empieza con esta actualización y no inventa movimientos antiguos.

Marketing permite elegir entre $10.000 y $20.000.000 por anuncio. La vista anticipa reconocimiento y apoyo usando la misma fórmula del pago. El alcance depende del cargo al que postulas; un monto comunal tiene menos efecto en Presidencia. Hay rendimientos decrecientes y un anuncio por canal y semana. El descuento de propaganda aumenta el alcance del presupuesto elegido, sin cambiar cuánto decides pagar.

Actividades contiene una agenda personalizada con actividad, frecuencia, canal, presupuesto por anuncio, tope semanal y tesorería mínima protegida. Puedes automatizar puerta a puerta, cabildos, prensa, mitines, recaudación, entrevistas, asambleas y trabajo territorial. El plan por etapas empieza con reconocimiento, pasa a propuestas y termina en movilización. La política automática sigue la relevancia de la agenda pública. Ejecutar la programación dos veces la misma semana no repite gastos. Los planes anteriores siguen disponibles. La programación solo funciona cuando avanzas el juego o la ejecutas explícitamente.

La semana base ahora tiene 100 horas. Finanzas permite encargos profesionales semanales, charlas cada cuatro semanas y trabajo parcial de 8 horas que entrega $120.000 personales por nueva semana. Estos ingresos pueden conservarse en ahorros o aportarse a la tesorería. No se financian con la cuenta electoral ni con presupuesto público.

Perfil presenta campañas individuales, votos, porcentajes y resultados cuando existen datos, junto con una cronología filtrable y hitos entre generaciones. Los resultados antiguos se recuperan del texto que estaba guardado; los campos ausentes se identifican como no registrados. Los expedientes de campaña nuevos conservan aportes y gastos acumulados.

## Protegidos y dirección electoral

En **Políticos → Mi organización**, incorpora figuras del directorio o busca un perfil joven de tu comuna. La red personal admite tres personas; la dirección electoral, ocho. La mentoría cuesta 8 h y 1 PP cada cuatro semanas, mejora preparación (hasta 90), lealtad y relación. Buscar un perfil cuesta 12 h, $150.000 generales y 2 PP, con trece semanas entre búsquedas. Los perfiles conservan personalidad, ambiciones y carrera autónoma. El abandono y la distancia programática desgastan lealtad trimestralmente; una confianza inferior a 20 termina el vínculo. Una autoridad leal aporta influencia trimestral.

La dirección se obtiene por 12 h y 3 PP, dura 208 semanas y requiere influencia 20 (12 para independientes), confianza 45 y respaldo ponderado de al menos 40: influencia × 0,9 + confianza × 0,45. El fundador de un partido constituido puede asumirla directamente. El trabajo interno existente permite construir estos apoyos sin ocupar un cargo público. La sucesión termina la dirección y transmite solo parte de la lealtad.

La dirección inscribe candidaturas reales desde la semana 8 hasta antes de la votación. Se respetan edad, territorio, experiencia y ciclos del escenario. Cada persona disputa una contienda anual y la red presenta una candidatura por cargo y territorio; tu candidatura ocupa su propia contienda. Los cargos superiores exigen trayectoria previa cuando el perfil proviene de otro ámbito territorial. La inscripción cuesta al fondo común $150.000 para concejal o alcalde, $600.000 para Presidencia y $300.000 para otros cargos. Las inscripciones retiradas no se reembolsan.

El fondo común recibe aportes explícitos de tesorería, con techo de $50.000.000. Sus recursos no se mezclan con ahorros, cuenta electoral, reserva por cargo ni presupuesto público. Cada candidatura puede recibir entre $0 y $2.000.000 por semana, sujeta al tope común y prioridad. Sin fondos suficientes se omite la asignación completa. Perder la dirección, retirar la candidatura o cerrar la elección detiene los gastos. El apoyo tiene rendimientos decrecientes y un máximo: no compra una victoria. Los resultados provienen del mismo reparto de cargos del mundo político; ganar aumenta influencia y relación, y el resultado queda en Perfil y en la organización. Las figuras competitivas conservan sus ambiciones incluso tras ganar.

Al cambiar de partido, el dinero permanece en la organización anterior y se termina la dirección y la red. Los retiros generacionales cierran el vínculo y sus planes: el reemplazo no hereda la mentoría. El historial conserva hasta 40 candidaturas y 32 decisiones. Las reglas están separadas de acciones, vista y validación en `src/features/organization/`; la selección de candidatos del mundo está en `src/features/world/candidates.js`.

## Negociación personal, oposición y efectos de largo plazo

En **Cargo → Situación del cargo**, un expediente permite negociar con referentes reales de la cámara o del órgano territorial. Se elige una persona y una enmienda; el juego anticipa su condición y los costos. Un pragmático busca viabilidad; un leal exige compromisos verificables; un competitivo prioriza su territorio; un doctrinario puede rechazar una propuesta distante aunque exista buena relación. El acuerdo moviliza solo una parte de la bancada. No equivale a controlar sus escaños completos y deja de aportar votos si cambia el interlocutor o su generación.

Las enmiendas alteran el proyecto: gradualidad reduce el alcance al 75 %, prioridad regional lo reduce al 80 % y dirige el 35 % de la cobertura nacional a las regiones pactadas, ampliar beneficiarios añade cobertura y costo, y evaluación conserva alcance con mayor plazo. Los cambios se acumulan una sola vez por tipo. Modificar el texto en la cámara revisora obliga a aprobar nuevamente origen y revisión. Los acuerdos generales por bancada siguen disponibles. Las promesas de una propuesta de alcance reducido registran cumplimiento parcial y una reputación menor que el cumplimiento completo.

**Cargo → Resultados y huella electoral** sigue inversiones financiadas, entregas y beneficios posteriores. El costo público se compromete al iniciar la ejecución; los ahorros y la campaña permanecen separados. La entrega financiada continúa si termina el mandato o cambia el personaje. El registro conserva la autoría y la gestión sucesora puede compartir parte de la visibilidad. Una reforma electoral financiada también conserva su ejecución y su efecto normativo después de dejar Presidencia. Los expedientes que ya estaban ejecutándose antes de esta actualización conservan su circuito anterior.

Las políticas tienen consecuencias por área, con costo de oportunidad visible para grupos distintos. Los beneficios adicionales tardan entre 13 y 52 semanas después de la entrega. Educación necesita un año; cuando el alcance es nacional reduce el desempleo hasta 0,12 puntos y aumenta el crecimiento hasta 0,08 puntos por inversión, multiplicados por el alcance aprobado. Salud y economía también pueden mejorar crecimiento; vivienda y transporte pueden reducir desempleo. Los resultados locales mejoran cobertura territorial. Son relaciones acotadas del modelo de juego, no un modelo macroeconómico real ni una simulación de deuda pública.

La agenda continúa mostrando urgencias. La huella electoral evoluciona por separado: preferencias económicas y de autoridad, confianza, balance de grupos y reconocimiento partidario. Requiere resultados o comunicación sostenida durante al menos tres semanas de un trimestre; un anuncio aislado no cambia las preferencias permanentes. La persuasión tiene límite trimestral y los efectos acumulados tienen techo y renovación generacional gradual. La huella entra en afinidad, recepción, participación y elecciones de otras figuras; conserva diferencias entre comunas, regiones y país. Las campañas financiadas de tu organización también aportan señales. La recepción adicional por trayectoria partidaria tiene un máximo de 6 %.

En **Cargo → Oposición y carrera**, una derrota o un cargo deliberante permite fiscalizar al gobierno local, regional o nacional, presentar alternativas basadas en un informe del último año y reconstruir la red vecinal. Una tarea tarda entre dos y cuatro semanas y cada tipo tiene trece semanas de separación. Los informes describen cobertura y recursos observados al abrir el expediente; no inventan corrupción ni ejecutan políticas sin aprobación o presupuesto. Reconstrucción entrega vínculos y voluntarios; las alternativas añaden influencia y reconocimiento. Los ejecutivos conservan su despacho y también pueden especializarse.

Cada especialidad admite tres niveles, consume horas y PP, aumenta negociación hasta 100 y reduce a 6 h la negociación personal del área desde nivel 2. Hay objetivos de oposición con informes y alternativa, especialización y construcción de poder colectivo, además de los anteriores. La sucesión conserva los registros, pero las tareas pendientes del personaje anterior se cierran sin regalar sus recompensas al heredero.

El malestar político tiene causas visibles: abandono, distancia programática, promesas sin cumplir y rivalidad. La mentoría lo reduce. Una figura competitiva con cargo puede disputar la dirección después de una advertencia previa. Hay cuatro semanas para pactar una renovación anticipada o competir con apoyos visibles; el silencio resuelve la votación una sola vez. Perder pausa las asignaciones y cierra el acceso a la dirección durante 52 semanas. El retiro de la figura cierra su disputa y el reemplazo no la hereda.

Las pruebas de estos procesos están junto a sus reglas y en `e2e/public-life.mjs`. Hay una simulación adicional de 83 años con inversiones, cambios de mandato, especialidades y efectos diferidos, con comprobación del guardado y tamaño acotado.

## Dónde buscar un fallo

| Síntoma | Empieza aquí | Prueba puntual |
|---|---|---|
| Negociación con personas y texto de una ley | `src/features/career/negotiation.js`, `negotiation-view.js` y `governance-rules.js` | `node --test src/features/career/negotiation.test.js` |
| Resultados diferidos, inversiones o huella electoral | `src/features/policy-effects/` y `src/features/electorate/legacy.js` | `node --test src/features/policy-effects/rules.test.js` |
| Oposición, informes o especialización | `src/features/opposition/` | `node --test src/features/opposition/rules.test.js` |
| Malestar, personalidad y disputas internas | `src/features/world/personality.js` y `src/features/organization/relations.js` | `node --test src/features/organization/relations.test.js` |
| Protegidos, dirección, candidaturas aliadas o presupuesto común | `src/features/organization/` · `rules.js`, `campaigns.js`, `weekly.js`, `actions.js`, `view.js` y `save.js` | `node --test src/features/organization/rules.test.js` · `node e2e/organization.mjs` |
| Creación, territorio o programa | `src/features/character/` · `identity.js`, `territory.js`, `platform.js` y sus vistas | Los casos de creación están en `e2e/career.mjs`. |
| Campaña, finanzas, sondeos o voluntarios | `src/features/campaign/` · `actions.js`, `rules.js` y `views/` para cada pestaña | `node --test src/features/campaign/rules.test.js` |
| Personal y planilla | `src/features/campaign/staff.js` y `staff-catalog.js` | El avance y el pago de personal se coordinan en `src/app/turn.js`. |
| Inscripción, escaños o segunda vuelta | `src/features/elections/` · `offices.js` (ciclo), `allocation.js` (escaños), `field.js` (votos), `count.js` (resultado), `runoff.js` (transferencias) | `node --test src/features/elections/*.test.js` |
| Necesidades de la comuna, contactos o huella de un proyecto | `src/features/territory/rules.js` y `src/features/campaign/territory.js` | `node --test src/features/territory/rules.test.js` |
| Agenda, afinidad o macroeconomía | `src/features/electorate/rules.js` y `src/features/campaign/rules.js` para el corte económico | `node --test src/features/electorate/rules.test.js` |
| Tramitación, presupuesto, servicios o compromisos | `src/features/career/governance-rules.js`, `governance.js`, `public-services.js` y `promises.js` | `node --test src/features/career/governance.test.js` |
| Mandato, proyectos, retiro o sucesión | `src/features/career/` · `mandate.js`, `profile.js`, `rules.js` | `node --test src/features/career/rules.test.js` |
| Congreso, quórum o filtros | `src/features/congress/chambers.js` y `panel.html` | Los controles se ejercitan en `e2e/career.mjs`. |
| Mundo, autoridades, aliados o rivales | `src/features/world/` · `rules.js`, `people.js`, `administration.js`, `directory.js` y `save.js` | `node --test src/features/world/rules.test.js` |
| Convicciones y prioridades | `src/features/programme/` | `node --test src/features/programme/rules.test.js` |
| Facciones, respaldo interno o coaliciones | `src/features/party/` | `node --test src/features/party/rules.test.js` |
| Noticiero, boletines y presentación | `src/features/newsroom/` · `rules.js`, `view.js`, `panel.html` y `styles.css` | `node --test src/features/newsroom/rules.test.js` |
| Presupuesto de anuncios y efecto por cargo | `src/features/campaign/advertising.js`, `actions.js` y `views/marketing.js` | `node --test src/features/campaign/planning.test.js` |
| Programación de campañas | `src/app/agenda.js`, `src/features/campaign/schedule-rules.js` y `schedule.html` | `e2e/campaign-planning.mjs` |
| Movimientos y trabajo personal | `src/features/campaign/ledger.js`, `personal-income.js`, `income-actions.js` y `finance-view.js` | `node --test src/features/campaign/planning.test.js` |
| Memoria de postulaciones y perfil | `src/features/career/campaign-history.js`, `history-view.js` y `history.html` | `node --test src/features/career/campaign-history.test.js` |
| Botones bloqueados, requisitos y guía | `src/ui/requirements.js`, `availability.js` y `play-guide.html` | `node --test src/ui/requirements.test.js` |
| Asignación, reserva y actividades | `src/features/campaign/funding.js`, `activities.js` y `activity-view.js` | `node --test src/features/campaign/activities.test.js` |
| Voto voluntario y reforma | `src/features/elections/participation.js` y `field.js` | `node --test src/features/elections/participation.test.js` |
| Partido propio y constitución | `src/features/party/foundation.js`, `foundation-actions.js` y `foundation-view.js` | `node --test src/features/party/foundation.test.js` |
| Crisis, debates o agenda social | `src/features/events/` y `src/features/electorate/society.js` | `node --test src/features/events/rules.test.js` |
| Sucesores y objetivos | `src/features/career/succession.js` y `succession-view.js` | `node --test src/features/career/succession.test.js` |
| Cargar, importar o migrar una partida | `src/features/save/codec.js` (coordinación), `structure.js` (tipos), `election.js` (candidatura), `governance.js` (gestión) y los validadores `save.js` de cada proceso | `node --test src/features/save/codec.test.js` |
| Reloj, avisos, pestañas o montaje de página | `src/app/turn.js`, `src/ui/`, `src/main.js` | `node --test tooling/page-fragments.test.js` |

Las reglas comprobables viven junto a sus pruebas. Los módulos de acciones leen o cambian el estado de la partida. Las vistas renderizan ese estado. `src/app/state.js` define el estado base y `src/app/render.js` coordina los refrescos. Los controles HTML se registran en un solo lugar, `src/main.js`. Vite ensambla las vistas HTML desde `index.html`.

Para investigar un aviso, busca su texto con `rg -n "texto del aviso" src` y abre primero el módulo encontrado. Para un botón, busca su manejador o su ID. Consulta el coordinador de turnos solo cuando el fallo ocurra al avanzar la fecha o atraviese varios procesos.

## Verificación

- `npm run check` ejecuta las pruebas de Node y la compilación.
- `npx playwright install chromium` instala el navegador para `npm run test:e2e`.
- Las pruebas de navegador separan la carrera base (`e2e/career.mjs`), los sistemas conectados (`e2e/dynamics.mjs`), los recorridos de uso (`e2e/usability.mjs`) , el noticiero (`e2e/newsroom.mjs`) la programación con finanzas (`e2e/campaign-planning.mjs`), la organización (`e2e/organization.mjs`) y la vida pública (`e2e/public-life.mjs`). Incluyen tres carreras de 82 años, una con puntos de recuperación RM, los siete cargos, servicios, promesas, encuestas, recuentos, respaldo interno, coaliciones, prioridades, acontecimientos, límites de delegación y sucesión.

[Auditoría y prioridades de jugabilidad](docs/gameplay-audit.md)
