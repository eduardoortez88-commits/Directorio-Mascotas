export interface Servicio {
  id: number;
  nombre: string;
  categoria: string;
  descripcion: string;
  direccion: string;
  telefono: string;
  horario: string;
  latitud: number;
  longitud: number;
  precision: number | null;
  foto: string;              // Foto principal (la primera), la usan las tarjetas del listado
  fotografias: string[];     // Todas las fotos del establecimiento
  recomendado: boolean;
  fecha: string;             // Fecha de registro (ISO)
} 
