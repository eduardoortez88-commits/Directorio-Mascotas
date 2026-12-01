import { Injectable } from '@angular/core';
import { Servicio } from '../models/servicio.model';

@Injectable({
  providedIn: 'root'
})
export class ServiciosService {

  private clave = 'servicios-mascotas';

  constructor() { }

  // Obtener todos los establecimientos
  obtenerServicios(): Servicio[] {
    const datos = localStorage.getItem(this.clave);

    if (datos) {
      return JSON.parse(datos);
    }
    return [];
  }

  // Obtener un establecimiento por su identificador
  obtenerServicioPorId(id: number): Servicio | undefined {
    return this.obtenerServicios().find(servicio => servicio.id === id);
  }

  // Registrar un nuevo establecimiento
  guardarServicio(servicio: Servicio): void {
    const servicios = this.obtenerServicios();
    servicios.push(servicio);
    localStorage.setItem(this.clave, JSON.stringify(servicios));
  }

  // Actualizar un establecimiento existente
  actualizarServicio(servicioActualizado: Servicio): void {
    const servicios = this.obtenerServicios().map(servicio =>
      servicio.id === servicioActualizado.id ? servicioActualizado : servicio
    );
    localStorage.setItem(this.clave, JSON.stringify(servicios));
  }

  // Eliminar un establecimiento
  eliminarServicio(id: number): void {
    let servicios = this.obtenerServicios();
    servicios = servicios.filter(servicio => servicio.id !== id);
    localStorage.setItem(this.clave, JSON.stringify(servicios));
  }

  eliminarTodosLosServicios(): void {
    localStorage.removeItem(this.clave);
  } 

  // Vibración suave: tomar foto, elegir de galería, abrir cosas
  async toque(): Promise<void> {
    try { await Haptics.impact({ style: ImpactStyle.Light }); } catch { /* sin vibrador o navegador */ }
  }

  // Vibración media: quitar foto, acciones destructivas
  async medio(): Promise<void> {
    try { await Haptics.impact({ style: ImpactStyle.Medium }); } catch { }
  }

  // Éxito: guardar, obtener GPS
  async exito(): Promise<void> {
    try { await Haptics.notification({ type: NotificationType.Success }); } catch { }
  }

  // Advertencia: validación fallida, límite de fotos
  async advertencia(): Promise<void> {
    try { await Haptics.notification({ type: NotificationType.Warning }); } catch { }
  }

  // Error: fallo de GPS, permisos denegados
  async error(): Promise<void> {
    try { await Haptics.notification({ type: NotificationType.Error }); } catch { }
  }

}

export { ServiciosService as Servicios };
