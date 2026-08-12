const API_URL = 'http://localhost:3000/paises';


let currentOffset = 0;
let currentLimite = 10;


const alertBox = document.getElementById('alert-box');
const tablaBody = document.getElementById('tabla-body');
const selectLimite = document.getElementById('select-limite');
const btnAnterior = document.getElementById('btn-anterior');
const btnSiguiente = document.getElementById('btn-siguiente');
const infoPaginacion = document.getElementById('info-paginacion');

const formCrear = document.getElementById('form-crear');
const formEliminar = document.getElementById('form-eliminar');


function mostrarAlerta(mensaje, esError = false) {
    alertBox.textContent = mensaje;
    alertBox.className = `alert ${esError ? 'alert-error' : 'alert-success'}`;
    alertBox.classList.remove('hidden');

    window.scrollTo({ top: 0, behavior: 'smooth' });

    setTimeout(() => {
        alertBox.classList.add('hidden');
    }, 5000);
}

function manejarErrorAxios(error) {
    console.error('Error capturado:', error);
    if (error.response) {
 
        const errorMsg = error.response.data?.error || error.response.data?.detalle || 'Error procesando solicitud.';
        mostrarAlerta(`(${error.response.status}): ${errorMsg}`, true);
    } else if (error.request) {

        mostrarAlerta('Imposible conectar con el servidor Backend. Verifique que Node.js esté corriendo.', true);
    } else {
        mostrarAlerta(`Error: ${error.message}`, true);
    }
}


async function cargarPaises() {
    try {
        tablaBody.innerHTML = '<tr><td colspan="6" class="text-center">Cargando...</td></tr>';

        const respuesta = await axios.get(API_URL, {
            params: {
                limite: currentLimite,
                offset: currentOffset
            }
        });

        const { datos, cantidad } = respuesta.data;
        renderizarTabla(datos);


        btnAnterior.disabled = currentOffset === 0;

        btnSiguiente.disabled = cantidad < currentLimite;

        infoPaginacion.textContent = `Registros ${currentOffset + 1} - ${currentOffset + cantidad}`;

    } catch (error) {
        manejarErrorAxios(error);
        tablaBody.innerHTML = '<tr><td colspan="6" class="text-center text-danger">Error al cargar datos.</td></tr>';
    }
}

function renderizarTabla(paises) {
    tablaBody.innerHTML = '';

    if (!paises || paises.length === 0) {
        tablaBody.innerHTML = '<tr><td colspan="6" class="text-center">No hay registros disponibles en este bloque.</td></tr>';
        return;
    }

    paises.forEach(p => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td><strong>${p.id}</strong></td>
            <td>${p.nombre}</td>
            <td>${p.continente}</td>
            <td>${Number(p.poblacion).toLocaleString('es-CL')}</td>
            <td>${p.pib_2019 ? '$' + Number(p.pib_2019).toLocaleString('es-CL') : 'N/A'}</td>
            <td>${p.pib_2020 ? '$' + Number(p.pib_2020).toLocaleString('es-CL') : 'N/A'}</td>
        `;
        tablaBody.appendChild(tr);
    });
}
function renderizarTabla(paises) {
    tablaBody.innerHTML = '';

    if (!paises || paises.length === 0) {
        tablaBody.innerHTML = '<tr><td colspan="5" class="text-center">No hay registros en este bloque.</td></tr>';
        return;
    }

    paises.forEach(p => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td><strong>${p.nombre}</strong></td>
            <td>${p.continente}</td>
            <td>${Number(p.poblacion).toLocaleString('es-CL')}</td>
            <td>${p.pib_2019 ? '$' + Number(p.pib_2019).toLocaleString('es-CL') : 'N/A'}</td>
            <td>${p.pib_2020 ? '$' + Number(p.pib_2020).toLocaleString('es-CL') : 'N/A'}</td>
        `;
        tablaBody.appendChild(tr);
    });
}

selectLimite.addEventListener('change', (e) => {
    currentLimite = parseInt(e.target.value);
    currentOffset = 0; // Reiniciar a la primera página
    cargarPaises();
});

btnSiguiente.addEventListener('click', () => {
    currentOffset += currentLimite;
    cargarPaises();
});

btnAnterior.addEventListener('click', () => {
    currentOffset = Math.max(0, currentOffset - currentLimite);
    cargarPaises();
});


formCrear.addEventListener('submit', async (e) => {
    e.preventDefault();

    const nuevoPais = {
        nombre: document.getElementById('crear-nombre').value.trim(),
        continente: document.getElementById('crear-continente').value.trim(),
        poblacion: document.getElementById('crear-poblacion').value,
        pib_2019: document.getElementById('crear-pib2019').value || 0,
        pib_2020: document.getElementById('crear-pib2020').value || 0
    };

    try {
        const respuesta = await axios.post(API_URL, nuevoPais);
        mostrarAlerta(`✅ ${respuesta.data.mensaje}`);
        formCrear.reset();
        cargarPaises(); // Recargar la tabla
    } catch (error) {
        manejarErrorAxios(error);
    }
});


formEliminar.addEventListener('submit', async (e) => {
    e.preventDefault();

    const nombre = document.getElementById('eliminar-nombre').value.trim();

    try {
        const respuesta = await axios.delete(API_URL, {
            params: { nombre }
        });
        mostrarAlerta(`🗑️ ${respuesta.data.mensaje}`);
        formEliminar.reset();
        cargarPaises(); // Recargar la tabla
    } catch (error) {
        manejarErrorAxios(error);
    }
});

cargarPaises();