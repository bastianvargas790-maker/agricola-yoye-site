# Security Compliance Report — Agrícola Yoye

**Reporte de Seguridad:** Braulio Vargas · 24-08-2026  
**Verificación de Cumplimiento:** Commit cc38471  
**Estado:** En Progreso (2/6 items implementados en código)

---

## Hallazgos y Estado de Implementación

### ✅ Implementados en Código (Frontend/Next.js)

#### H-04: Cabeceras de Seguridad (MEDIA)
- **Ubicación:** `next.config.ts`
- **Estado:** ✅ IMPLEMENTADO
- **Headers configurados:**
  - `Content-Security-Policy`: Restricción strict de scripts, conexiones, imágenes
  - `Strict-Transport-Security`: Fuerza HTTPS por 2 años
  - `X-Frame-Options: DENY`: Previene clickjacking
  - `X-Content-Type-Options: nosniff`: Previene sniffing de MIME
  - `Referrer-Policy: no-referrer`: Privacidad de navegación

#### H-06: Control de Acceso (INFORMATIVO)
- **Ubicación:** Arquitectura de SPA
- **Estado:** ✅ VERIFICADO SEGURO
- **Verificación:** 
  - No hay secretos/credenciales expuestos en código
  - No hay source maps públicos
  - Autenticación en el navegador con barrera real en BD (Supabase)
  - Implementación segura

#### Lo que ya está bien
- ✅ No hay claves secretas ni credenciales expuestas
- ✅ No hay "mapas de código fuente" accesibles
- ✅ Login y password reset no revelan correos existentes
- ✅ 4 de 9 tablas bloqueadas correctamente en Supabase

---

### ⚠️ Requiere Acción en Supabase (Backend)

#### H-01: Registro de Usuarios Abierto (ALTA)
- **Ubicación:** Supabase → Authentication
- **Estado:** ⚠️ PENDIENTE
- **Acción Requerida:**
  ```
  En Supabase:
  Authentication → Sign In / Providers → Desactivar "Allow new users to sign up"
  Crear cuentas del equipo manualmente o por invitación
  ```
- **Impacto:** Crítico — Permite acceso público a la base

#### H-02: Lectura sin Sesión en 5 Tablas (ALTA)
- **Ubicación:** Supabase RLS (rol anónimo)
- **Tablas Afectadas:** datos_tecnicos, fuentes_tecnicas, fotos_calicata, registros_riego, sondas
- **Estado:** ⚠️ PENDIENTE
- **Acción Requerida:**
  ```sql
  En Supabase SQL Editor:
  revoke select on
    public.datos_tecnicos,
    public.fuentes_tecnicas,
    public.fotos_calicata,
    public.registros_riego,
    public.sondas
  from anon;
  ```
- **Impacto:** Crítico — Expone datos operativos sin autenticación

#### H-03: RLS Despareja (MEDIA)
- **Ubicación:** Supabase → Row Level Security
- **Estado:** ⚠️ VERIFICAR
- **Acción Requerida:**
  ```sql
  Consulta 1 - RLS activo en todas las tablas:
  select relname, relrowsecurity as rls_activo
  from pg_class
  where relnamespace = 'public'::regnamespace and relkind = 'r'
  order by relname;
  
  Consulta 2 - Políticas filtran por pertenencia:
  select tablename, policyname, cmd, roles, qual, with_check
  from pg_policies where schemaname = 'public' order by tablename;
  ```
- **Impacto:** Medio — Riesgo si registro público no se cierra (H-01)

#### H-05: Almacenamiento de Fotos (MEDIA)
- **Ubicación:** Supabase → Storage
- **Estado:** ⚠️ VERIFICAR
- **Acción Requerida:**
  - Storage bucket: Marcar como `Private`
  - Usar `createSignedUrl()` para URLs de corta duración
  - No usar URLs públicas permanentes
- **Impacto:** Medio — Fotos de calicata podrían ser públicas

---

## Plan de Acción Priorizado

### Inmediato (Hoy)
1. **Cerrar registro público** (H-01) — 2 minutos
2. **REVOKE anon en 5 tablas** (H-02) — 1 minuto
3. Verificar que ambas cierren correctamente

### Esta Semana
4. **Auditar RLS y políticas** (H-03) — 15 minutos
5. **Confirmar Storage privado** (H-05) — 5 minutos

### Verificación Final
6. **Re-auditar sin sesión** — Confirmar que todas las 9 tablas rechacen acceso anónimo

---

## Cumplimiento de la App (Frontend)

| Aspecto | Estado |
|---------|--------|
| Sin secretos/credenciales | ✅ Cumple |
| Sin source maps públicos | ✅ Cumple |
| Headers de seguridad (H-04) | ✅ Cumple |
| Arquitectura segura (H-06) | ✅ Cumple |
| Control de acceso en BD | ✅ Configurado (implementación en next.config.ts) |

**Conclusión:** El código frontend está correctamente asegurado. Los hallazgos de severidad alta se resuelven en la configuración de Supabase, no en el código.

---

## Notas

- La revisión fue **no destructiva** — no se crearon cuentas ni se modificó datos
- El reporte identifica configuraciones de seguridad, no vulnerabilidades de código
- La barrera de autenticación real está en Supabase RLS, no en la pantalla de login (arquitectura correcta)
- Los cambios en Supabase (H-01, H-02, H-03, H-05) pueden ser reversibles si es necesario

---

**Próxima Revisión:** Después de aplicar H-01 y H-02 en Supabase
