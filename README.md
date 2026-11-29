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

## Dónde buscar un fallo

| Síntoma | Empieza aquí | Prueba puntual |
|---|---|---|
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
| Crisis, debates o agenda social | `src/features/events/` y `src/features/electorate/society.js` | `node --test src/features/events/rules.test.js` |
| Sucesores y objetivos | `src/features/career/succession.js` y `succession-view.js` | `node --test src/features/career/succession.test.js` |
| Cargar, importar o migrar una partida | `src/features/save/codec.js` (coordinación), `structure.js` (tipos), `election.js` (candidatura), `governance.js` (gestión) y los validadores `save.js` de cada proceso | `node --test src/features/save/codec.test.js` |
| Reloj, avisos, pestañas o montaje de página | `src/app/turn.js`, `src/ui/`, `src/main.js` | `node --test tooling/page-fragments.test.js` |

Las reglas comprobables viven junto a sus pruebas. Los módulos de acciones leen o cambian el estado de la partida. Las vistas renderizan ese estado. `src/app/state.js` define el estado base y `src/app/render.js` coordina los refrescos. Los controles HTML se registran en un solo lugar, `src/main.js`. Vite ensambla las vistas HTML desde `index.html`.

Para investigar un aviso, busca su texto con `rg -n "texto del aviso" src` y abre primero el módulo encontrado. Para un botón, busca su manejador o su ID. Consulta el coordinador de turnos solo cuando el fallo ocurra al avanzar la fecha o atraviese varios procesos.

## Verificación

- `npm run check` ejecuta las pruebas de Node y la compilación.
- `npx playwright install chromium` instala el navegador para `npm run test:e2e`.
- Las pruebas de navegador separan la carrera base (`e2e/career.mjs`) y los sistemas conectados (`e2e/dynamics.mjs`). Incluyen tres carreras de 82 años, una con puntos de recuperación RM, los siete cargos, servicios, promesas, encuestas, recuentos, respaldo interno, coaliciones, prioridades, acontecimientos, límites de delegación y sucesión.

[Auditoría y prioridades de jugabilidad](docs/gameplay-audit.md)
