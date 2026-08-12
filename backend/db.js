require('dotenv').config();
const { Pool } = require('pg');


const pool = new Pool({
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || 'postgres',
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 5432,
    database: process.env.DB_DATABASE || 'evaluacion_paises',
});

// Probar conexión inicial
pool.connect((err, client, release) => {
    if (err) {
        console.error('Error al conectar con la base de datos PostgreSQL:', err.stack);
    } else {
        console.log('Conexión exitosa a la base de datos PostgreSQL');
        release();
    }
});

module.exports = pool;