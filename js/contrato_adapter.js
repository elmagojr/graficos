(function (global) {
    function esNumero(valor) {
        return (typeof valor === 'number' && Number.isFinite(valor)) ||
            (typeof valor === 'string' && valor.trim() !== '' && Number.isFinite(Number(valor)));
    }

    function crearId(nombre) {
        return nombre.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
    }

    function crearTitulo(tituloBase, nombreMedida) {
        const sufijo = nombreMedida.toLowerCase() === 'porcentaje' ? '%' : nombreMedida.toUpperCase();
        const marca = `(${sufijo})`;
        const titulo = tituloBase || 'Reporte';
        return titulo.toUpperCase().includes(marca) ? titulo : `${titulo} ${marca}`;
    }

    global.adaptarDatosAlContrato = function () {
        const contratoExistente = global.contratoData;
        if (contratoExistente && Array.isArray(contratoExistente.distribuciones)) {
            return contratoExistente;
        }

        const filas = global.dataSisc;
        if (!Array.isArray(filas) || filas.length === 0) {
            throw new Error('No se encontraron datos de reporte en data.js.');
        }

        const registroGeneral = Array.isArray(global.dataGeneral)
            ? (global.dataGeneral[0] || {})
            : (global.dataGeneral || {});
        const llaveNombre = Object.keys(filas[0]).find(llave => llave.toLowerCase() === 'nombre');
        if (!llaveNombre || filas.some(fila => typeof fila[llaveNombre] === 'undefined' || fila[llaveNombre] === null)) {
            throw new Error('Los registros de data.js deben incluir una columna Nombre.');
        }

        const llaves = Array.from(new Set(filas.reduce((resultado, fila) => resultado.concat(Object.keys(fila)), [])));
        const medidas = llaves.filter(llave =>
            llave !== llaveNombre && filas.every(fila => esNumero(fila[llave]))
        );
        if (medidas.length === 0) {
            throw new Error('No se encontraron columnas numéricas para construir las distribuciones.');
        }

        const labels = filas.map(fila => String(fila[llaveNombre]));
        const tituloBase = registroGeneral.tituloGrafico || '';
        const distribuciones = medidas.map(medida => {
            const nombre = medida.toLowerCase() === 'porcentaje'
                ? 'Por Porcentaje (%)'
                : `Por ${medida}`;
            return {
                id: crearId(medida),
                nombre,
                tituloGrafico: crearTitulo(tituloBase, medida),
                labels: labels.slice(),
                datasets: [{
                    label: medida,
                    data: filas.map(fila => Number(fila[medida]))
                }]
            };
        });

        const filtros = Array.isArray(global.dataFiltros)
            ? global.dataFiltros.map(filtro => ({
                descripcion: String(filtro.DES || filtro.descripcion || ''),
                valor: String(typeof filtro.FILTRO !== 'undefined' ? filtro.FILTRO : (filtro.valor || ''))
            }))
            : [];

        const contrato = {
            meta: {
                titulo1: registroGeneral.titulo1 || '',
                titulo2: registroGeneral.titulo2 || '',
                titulo3: registroGeneral.titulo3 || '',
                logoUrl: registroGeneral.logoUrl || ''
            },
            filtros,
            configuracion: {
                tipoGraficoInicial: registroGeneral.tipoGrafico || 'bar',
                orientacion: 'vertical',
                agruparColaDespuesDe: 0,
                etiquetaCola: 'Otros'
            },
            distribuciones
        };

        global.contratoData = contrato;
        return contrato;
    };
})(window);
