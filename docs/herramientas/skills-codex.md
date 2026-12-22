# Skills de trabajo de Galiciana en Codex

`skills-codex.json` registra las fuentes y revisiones exactas de las 52 skills instaladas desde repositorios en el Mac. `restaurar-skills.mjs` las copia al directorio `.agents/skills` del espacio indicado para que Codex las encuentre al abrirlo. Se verificó la restauración completa de las 51 iniciales en un directorio temporal independiente del perfil del Mac. El manifiesto incorpora Bencium Innovative UX Designer 3.1.5, instalado globalmente y restaurado por separado desde la revisión exacta, con contenido idéntico.

```sh
node docs/herramientas/restaurar-skills.mjs /ruta/al/espacio/de/trabajo
```

Para restaurar sólo algunas, añade sus nombres al final. El script necesita Node.js, npm y acceso a los repositorios públicos de origen. Devuelve error e indica los nombres que quedan por restaurar si falla algún origen. Las copias locales de `.agents/skills` y el `skills-lock.json` generado por el instalador se mantienen fuera de los commits.

Las skills integradas de Codex y las que suministran plugins se habilitan con la cuenta y los plugins de cada entorno. El manifiesto cubre las instalaciones desde repositorios, entre ellas Emil, Impeccable, UI UX Pro Max, Lighthouse, ibelick, Anthropic y Bencium.
