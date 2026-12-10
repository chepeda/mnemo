// Expo's static web render can resolve a package's Node condition. Use the
// jsPDF ESM build explicitly so Metro never parses AMD calls
// from jsPDF's Node entry point.
export const { jsPDF } = require("jspdf/dist/jspdf.es.min.js") as typeof import("jspdf");
