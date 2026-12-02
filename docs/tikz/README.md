# Subsistema gráfico TikZ — paquete de trabajo

Estado: MVP y ampliación de geometría implementados. Base: main, 3bad682b1b90a2a2823d292dfb8486b300014476 (2026-12-02). Rama: dot/tikz.

Objetivo: reducir tiempo, código manual y carga cognitiva al crear figuras científicas, sin limitar TikZ libre ni romper la arquitectura de Notas LaTeX. La aplicación sigue siendo la copia maestra; Overleaf compila.

## Orden de lectura
1. [Contexto y restricciones](CONTEXTO.md)
2. [Arquitectura y contrato](ARQUITECTURA.md)
3. [Requisitos verificables](REQUISITOS.md)
4. [Fases y puertas de entrega](FASES.md)
5. [Prompts para agentes](PROMPTS.md)
6. [Validación y medición](VALIDACION.md)

Los documentos de diseño conservan el plan original. Para el contrato
implementado, consulta [DEC-040](../../decisiones/DEC-040-graficos-tikz.md).

## Inicio rápido

Abre `index.html`, elige **Gráfico TikZ** y selecciona **TikZ libre** o
**Plantilla**. Autoriza TikZ y, si lo requiere el gráfico, PGFPlots en
**Gestionar paquetes** antes de exportar. No se necesita servidor.

[Guía breve de uso, personalización y extensión](GUIA.md).

## Estado por fases
- [x] P0: auditoría y decisión de alcance.
- [x] P1: bloque gráfico libre y exportación.
- [x] P2: plantillas matemáticas y vista previa.
- [ ] P3: composición paramétrica y reutilización.
- [ ] P4 (parcial): superficies, planos tangentes y curvas 3D implementados; quedan otros gráficos avanzados y aceleradores.
- [ ] P5: extensiones y evaluación de rendimiento.

Consulta el [registro de ejecución](EJECUCION.md) para las pruebas, mediciones y límites verificados.
