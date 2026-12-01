import { Component } from '@angular/core';
import { Router } from '@angular/router';

@Component({
  selector: 'app-root',
  templateUrl: 'app.component.html',
  styleUrls: ['app.component.scss'],
  standalone: false,
})
export class AppComponent {
  protected serviciosDesplegado = false;

  protected readonly categoriasServicios = [
    { nombre: 'Veterinaria', valor: 'Veterinaria', icon: 'medkit-outline' },
    { nombre: 'Estética y peluquería', valor: 'Estética y peluquería', icon: 'cut-outline' },
    { nombre: 'Tienda de mascotas', valor: 'Tienda de mascotas', icon: 'bag-handle-outline' },
    { nombre: 'Alojamiento y guardería', valor: 'Alojamiento y guardería', icon: 'bed-outline' },
    { nombre: 'Adiestramiento', valor: 'Adiestramiento', icon: 'ribbon-outline' },
    { nombre: 'Refugio animal', valor: 'Refugio animal', icon: 'heart-outline' },
    { nombre: 'Otro servicio', valor: 'Otro servicio', icon: 'apps-outline' },
  ];

  protected readonly appPages = [
    { title: 'Inicio', url: 'inicio', icon: 'home-outline' },
    { title: 'Servicios', url: 'servicios', icon: 'storefront-outline' },
    { title: 'Detalles', url: 'detalles', icon: 'information-circle-outline' },
    { title: 'Editar', url: 'editar', icon: 'create-outline' },
    { title: 'Mapa', url: 'mapa', icon: 'map-outline' },
    { title: 'Registrar servicio', url: 'registrar-servicios', icon: 'add-circle-outline' },
  ];
  protected readonly labels = [];

  constructor(private router: Router) {}

  protected toggleServicios(event: Event): void {
    event.preventDefault();
    event.stopPropagation();
    this.serviciosDesplegado = !this.serviciosDesplegado;
  }

  protected esServiciosSinCategoria(): boolean {
    return this.router.isActive('/servicios', {
      paths: 'exact',
      queryParams: 'exact',
      fragment: 'ignored',
      matrixParams: 'ignored',
    });
  }
}
