# Carnaval Uruguay · v0.4.2 (pruebas)

[Probar el juego en GitHub Pages](https://porg21.github.io/Carnaval-Uruguay/)

- Cuentas Supabase y actualización automática de partidas v0.3 a v0.4. Registro con usuario y contraseña; correo real opcional para recuperación. Las cuentas sin correo emplean una dirección interna aleatoria no enrutable y no admiten recuperación automática.
- Recuperación de contraseña por email mediante Supabase Auth. La URL de retorno debe estar autorizada: https://porg21.github.io/Carnaval-Uruguay/ . El SMTP predeterminado de Supabase solo envía a integrantes autorizados del equipo; para cuentas públicas es necesario SMTP personalizado.
- Calendario semanal, mensual y anual (cuatro semanas simuladas por mes), ensayos repetidos y reserva anticipada de fechas.
- Club: organización de festivales y festibailes, 4–8 conjuntos invitados, alquiler de espacios, venta de entradas, cantina, merchandising y barra.
- Invitaciones con aceptación o rechazo, sin afinidad. Finanzas con detalle de ingresos, costos y mantenimiento.
- Formaciones fijas, mercado, profesionales, Prueba de Admisión y progreso de temporadas de la v0.3.

La competición completa de febrero (jurado, rondas, Liguilla, Fallos) y las fechas reales del calendario quedan pendientes. Valores económicos y aforos de la v0.4 son parámetros iniciales de prueba.

Código estático en GitHub Pages. El cliente usa exclusivamente una clave pública de Supabase; nunca se deben incluir secretos del servidor.
