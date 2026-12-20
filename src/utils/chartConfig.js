export function buildExportToolbar(filename) {
  return {
    show: true,
    offsetX: 0,
    offsetY: -4,
    tools: {
      download: true,
      selection: false,
      zoom: false,
      zoomin: false,
      zoomout: false,
      pan: false,
      reset: false,
    },
    export: {
      csv: {
        filename,
        columnDelimiter: ",",
        headerCategory: "Categoría",
        headerValue: "Valor",
      },
      svg: {
        filename,
      },
      png: {
        filename,
      },
    },
  };
}