// Venenos del suplemento CS2 (valores copiados de su tabla de venenos): salvación de CON y efecto.
export const VENENOS_PRESET = [
  { clave: 'aminiita', nombre: 'Raíz de aminiita (CS2)', cd: 12, salva: 'C', efecto: 'dano', dano: '3d6' },
  { clave: 'yerba', nombre: 'Pasta de yerba azul (CS2): paralizado 1d4 rondas', cd: 12, salva: 'C', efecto: 'paralisis', dado: '1d4' },
  { clave: 'polvo', nombre: 'Polvo somnoliento (CS2): sueño 1d4 horas', cd: 12, salva: 'C', efecto: 'paralisis', horas: true },
  { clave: 'nuzule', nombre: 'Aceite de nuzule (CS2): inconsciente 3 rondas', cd: 15, salva: 'C', efecto: 'paralisis', dado: '3' },
]
