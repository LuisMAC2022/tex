# Subsistema gráfico TikZ — paquete de trabajo

Estado: planificación, sin implementación. Base: main, 3bad682b1b90a2a2823d292dfb8486b300014476 (2026-12-02). Rama: dot/tikz.

Objetivo: reducir tiempo, código manual y carga cognitiva al crear figuras científicas, sin limitar TikZ libre ni romper la arquitectura de Notas LaTeX. La aplicación sigue siendo la copia maestra; Overleaf compila.

## Orden de lectura
1. [Contexto y restricciones](CONTEXTO.md)
2. [Arquitectura y contrato](ARQUITECTURA.md)
3. [Requisitos verificables](REQUISITOS.md)
4. [Fases y puertas de entrega](FASES.md)
5. [Prompts para agentes](PROMPTS.md)
6. [Validación y medición](VALIDACION.md)

Leer también ../../INVARIANTES.md y ../../PROTOCOLO.md antes de tocar código. Este dossier es una propuesta de trabajo, no sustituye las decisiones aceptadas ni describe funcionalidad ya entregada.

## Inicio rápido
Ejecutar el prompt P0 de PROMPTS.md. Continuar por P1 y P2 solo después de cerrar cada puerta. El MVP termina en P2. P3–P5 son incrementos opcionales, no autorizan una reescritura general del editor.

## Estado inicial
- [ ] P0: auditoría y decisión de alcance.
- [ ] P1: bloque gráfico libre y exportación.
- [ ] P2: plantillas matemáticas y vista previa.
- [ ] P3: composición paramétrica y reutilización.
- [ ] P4: aceleradores de escritura y 3D.
- [ ] P5: extensiones y evaluación de rendimiento.

No se han ejecutado pruebas ni implementado cambios funcionales en este commit.
