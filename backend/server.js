const express = require('express');
const cors = require('cors');
const path = require('path');
const Cursor = require('pg-cursor');
const pool = require('./db');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

const frontendPath = path.join(__dirname, '..', 'frontend');
app.use(express.static(frontendPath));


app.get('/paises', async (req, res, next) => {
    const limite = parseInt(req.query.limite) || 10;
    const offset = parseInt(req.query.offset) || 0;

    let client;
    try {
        client = await pool.connect();

       
        const queryText = `
            SELECT 
                p.nombre,
                p.continente,
                p.poblacion,
                pib.pib_2019,
                pib.pib_2020
            FROM paises p
            LEFT JOIN paises_pib pib ON p.nombre = pib.nombre
            ORDER BY p.nombre ASC
        `;

        const cursor = client.query(new Cursor(queryText));

        if (offset > 0) {
            await new Promise((resolve, reject) => {
                cursor.read(offset, (err) => {
                    if (err) reject(err);
                    else resolve();
                });
            });
        }

        const filas = await new Promise((resolve, reject) => {
            cursor.read(limite, (err, rows) => {
                if (err) reject(err);
                else resolve(rows);
            });
        });

        cursor.close(() => {
            client.release();
        });

        return res.json({
            limite,
            offset,
            cantidad: filas.length,
            datos: filas
        });

    } catch (error) {
        if (client) client.release();
        next(error);
    }
});


app.post('/paises', async (req, res, next) => {
    const { nombre, continente, poblacion, pib_2019, pib_2020 } = req.body;

    if (!nombre || !continente || poblacion === undefined) {
        return res.status(400).json({
            error: 'Debe ingresar nombre, continente y población del país.'
        });
    }

    let client;
    try {
        client = await pool.connect();
        await client.query('BEGIN');

        const insertPais = `
            INSERT INTO paises (nombre, continente, poblacion)
            VALUES ($1, $2, $3) RETURNING nombre;
        `;
        await client.query(insertPais, [nombre.trim(), continente.trim(), parseInt(poblacion)]);

        const insertPib = `
            INSERT INTO paises_pib (nombre, pib_2019, pib_2020)
            VALUES ($1, $2, $3);
        `;
        await client.query(insertPib, [
            nombre.trim(),
            pib_2019 ? parseInt(pib_2019) : 0,
            pib_2020 ? parseInt(pib_2020) : 0
        ]);

        const insertAuditoria = `
            INSERT INTO paises_data_web (nombre_pais, accion)
            VALUES ($1, 1)
            ON CONFLICT (nombre_pais) DO UPDATE SET accion = 1;
        `;
        await client.query(insertAuditoria, [nombre.trim()]);

        await client.query('COMMIT');

        return res.status(201).json({
            mensaje: `País '${nombre}' registrado exitosamente con sus datos.`
        });

    } catch (error) {
        if (client) await client.query('ROLLBACK');
        next(error);
    } finally {
        if (client) client.release();
    }
});

app.delete('/paises', async (req, res, next) => {
    const { nombre } = req.query;

    if (!nombre) {
        return res.status(400).json({
            error: 'Debe especificar el parámetro ?nombre= para eliminar.'
        });
    }

    let client;
    try {
        client = await pool.connect();
        await client.query('BEGIN');

        const buscarQuery = 'SELECT nombre FROM paises WHERE LOWER(nombre) = LOWER($1);';
        const resBuscar = await client.query(buscarQuery, [nombre.trim()]);

        if (resBuscar.rows.length === 0) {
            await client.query('ROLLBACK');
            return res.status(404).json({
                error: `No se encontró el país '${nombre}'.`
            });
        }

        const nombreExacto = resBuscar.rows[0].nombre;

        const insertAuditoria = `
            INSERT INTO paises_data_web (nombre_pais, accion)
            VALUES ($1, 0)
            ON CONFLICT (nombre_pais) DO UPDATE SET accion = 0;
        `;
        await client.query(insertAuditoria, [nombreExacto]);

        await client.query('DELETE FROM paises_pib WHERE nombre = $1;', [nombreExacto]);

        await client.query('DELETE FROM paises WHERE nombre = $1;', [nombreExacto]);

        await client.query('COMMIT');

        return res.json({
            mensaje: `País '${nombreExacto}' eliminado correctamente.`
        });

    } catch (error) {
        if (client) await client.query('ROLLBACK');
        next(error);
    } finally {
        if (client) client.release();
    }
});

app.use((err, req, res, next) => {
    console.error('Error en el servidor:', err);
    res.status(500).json({
        error: 'Error interno en el servidor o consulta SQL.',
        detalle: err.message
    });
});

app.listen(PORT, () => {
    console.log(`Servidor corriendo en http://localhost:${PORT}`);
});

app.use((err, req, res, next) => {
    console.error(' Error en la base de datos/servidor:', err);
    res.status(500).json({
        error: 'Error interno en el servidor o en la consulta SQL.',
        detalle: err.message
    });
});
