import type { Escandallo } from '../../types/escandallo';

export class ExcelExportService {
  async export(_escandallo: Escandallo): Promise<void> {
    // TODO: conectar con una libreria como SheetJS o ExcelJS y una plantilla .xlsx.
    // El servicio queda aislado para no acoplar la UI a la futura exportacion.
    throw new Error('La exportacion a Excel esta preparada, pero aun no implementada en el MVP.');
  }
}
