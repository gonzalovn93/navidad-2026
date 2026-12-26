import {
  AwardKey,
  GoalCategory,
  GoalPriority,
  GoalQuarter,
  MonthAnchor,
  MonthIndex,
  Person,
  PlanState,
  RuletaDeck,
  RuletaDeckKey,
  TriviaQuestion,
  TripStatus,
  TripType,
  WishCategory,
} from '../types/plan';

export const TEMPLATE_STORAGE_KEY = 'recap-2026-plan-2027-v1';
export const LAN_STORAGE_KEY = 'recap-2026-local-lan-v1';
export const VAULT_STORAGE_KEY = 'recap-2026-private-vault-v1';
export const STORAGE_KEY = TEMPLATE_STORAGE_KEY;

export const INITIAL_TOMBSTONES: Record<string, number> = {
  'goal-my2nzxpx-hgpl': 1798184601980,
  'goal-f6c031f8': 1798185073141,
};

export const DEFAULT_COUPLE_NAMES: [string, string] = ['Nico', 'Sofi'];

export function hasCustomCoupleNames(names?: [string, string]): boolean {
  if (!names) return false;
  const a = names[0]?.trim() || '';
  const b = names[1]?.trim() || '';
  if (!a && !b) return false;
  return !(a === 'Persona 1' && b === 'Persona 2');
}

export function displayPerson(
  person: Person,
  coupleNames?: [string, string]
): string {
  if (person === 'Los dos') return 'Los dos';
  if (person === 'Gonza') {
    return coupleNames?.[0]?.trim() || 'Persona 1';
  }
  return coupleNames?.[1]?.trim() || 'Persona 2';
}

export function formatCoupleLabel(coupleNames?: [string, string]): string {
  if (!hasCustomCoupleNames(coupleNames)) {
    return 'Plan en pareja';
  }
  const a = coupleNames?.[0]?.trim() || 'Persona 1';
  const b = coupleNames?.[1]?.trim() || 'Persona 2';
  return `${a} & ${b}`;
}

export function formatCoupleMonogram(coupleNames?: [string, string]): string {
  if (!hasCustomCoupleNames(coupleNames)) {
    return '2027';
  }
  const a = (coupleNames?.[0]?.trim() || 'P')[0].toUpperCase();
  const b = (coupleNames?.[1]?.trim() || 'P')[0].toUpperCase();
  return `${a} & ${b}`;
}

export function formatCoupleSlug(coupleNames?: [string, string]): string {
  if (!hasCustomCoupleNames(coupleNames)) return 'recap-2026-plan-2027';
  const raw = `${coupleNames?.[0] || ''}-${coupleNames?.[1] || ''}`
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return raw ? `plan-2027-${raw}` : 'recap-2026-plan-2027';
}

export const MONTHS_SHORT: Record<MonthIndex, string> = {
  0: 'Ene',
  1: 'Feb',
  2: 'Mar',
  3: 'Abr',
  4: 'May',
  5: 'Jun',
  6: 'Jul',
  7: 'Ago',
  8: 'Sep',
  9: 'Oct',
  10: 'Nov',
  11: 'Dic',
};

export const MONTHS_FULL: Record<MonthIndex, string> = {
  0: 'Enero',
  1: 'Febrero',
  2: 'Marzo',
  3: 'Abril',
  4: 'Mayo',
  5: 'Junio',
  6: 'Julio',
  7: 'Agosto',
  8: 'Septiembre',
  9: 'Octubre',
  10: 'Noviembre',
  11: 'Diciembre',
};

export const ALL_MONTHS: MonthIndex[] = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];

export const PEOPLE: Person[] = ['Gonza', 'Anita', 'Los dos'];

export const AWARD_META: Record<
  AwardKey,
  { emoji: string; label: string; placeholderTitle: string; placeholderDetail: string }
> = {
  bestTrip: {
    emoji: '✈️',
    label: 'Mejor viaje o escapada',
    placeholderTitle: 'Destino o escapada favorita',
    placeholderDetail: 'Detalle breve',
  },
  bestFood: {
    emoji: '🍽️',
    label: 'Mejor comida juntos',
    placeholderTitle: 'Restaurante, plato o cena',
    placeholderDetail: 'Qué lo hizo especial',
  },
  funniestMoment: {
    emoji: '😂',
    label: 'Momento más gracioso',
    placeholderTitle: 'La anécdota del año',
    placeholderDetail: 'Contexto breve',
  },
  biggestPride: {
    emoji: '🏆',
    label: 'Mayor orgullo del año',
    placeholderTitle: 'Logro o hito principal',
    placeholderDetail: 'Por qué importa',
  },
};

export const GOAL_CATEGORIES: Array<{
  key: GoalCategory;
  emoji: string;
  label: string;
  subtitle: string;
}> = [
  {
    key: 'personal_chamba',
    emoji: '💼',
    label: 'Personal & Trabajo',
    subtitle: 'Proyectos, carrera y aprendizaje.',
  },
  {
    key: 'salud',
    emoji: '💪',
    label: 'Salud & Bienestar',
    subtitle: 'Ejercicio, chequeos, descanso y alimentación.',
  },
  {
    key: 'relacion',
    emoji: '❤️',
    label: 'Relación',
    subtitle: 'Citas, rituales y tiempo juntos.',
  },
  {
    key: 'familia',
    emoji: '👨‍👩‍👧',
    label: 'Familia & Hogar',
    subtitle: 'Tiempo en familia y proyectos de casa 2027.',
  },
  {
    key: 'social',
    emoji: '🥂',
    label: 'Social & Amigos',
    subtitle: 'Comunidad, juntas con amigos y recibir en casa.',
  },
  {
    key: 'finanzas',
    emoji: '💰',
    label: 'Finanzas',
    subtitle: 'Ahorros, presupuesto y metas económicas.',
  },
];

export const GOAL_PRIORITY_META: Record<
  GoalPriority,
  { emoji: string; label: string; shortLabel: string }
> = {
  clave: { emoji: '🔥', label: '🔥 Clave 2027', shortLabel: 'Clave 2027' },
  importante: { emoji: '⭐', label: '⭐ Importante', shortLabel: 'Importante' },
  ojala: { emoji: '💭', label: '💭 Ojalá', shortLabel: 'Ojalá' },
};

export const GOAL_QUARTERS: GoalQuarter[] = ['Q1', 'Q2', 'Q3', 'Q4', 'Todo el año'];

export const TRIP_TYPES: TripType[] = [
  'Escapada finde',
  'Viaje grande',
  'Visita familiar',
  'Playa / Relax',
];

export const TRIP_STATUS_META: Record<
  TripStatus,
  { emoji: string; label: string; badgeText: string }
> = {
  confirmado: {
    emoji: '✅',
    label: '✅ Confirmado',
    badgeText: 'Confirmado',
  },
  evaluacion: {
    emoji: '🤔',
    label: '🤔 En evaluación',
    badgeText: 'En evaluación',
  },
  suenos: {
    emoji: '🌠',
    label: '🌠 Lista de sueños',
    badgeText: 'Lista de sueños',
  },
};

export const WISH_CATEGORIES: WishCategory[] = [
  'Amor',
  'Viajes',
  'Familia',
  'Chamba',
  'Salud',
  'Depa & Hogar',
  'Sueño loco',
];

export const DEFAULT_RULETA_DECKS: Record<RuletaDeckKey, RuletaDeck> = {
  pelicula: {
    key: 'pelicula',
    emoji: '🎬',
    label: 'Película para esta noche',
    items: [
      'About Time (Cuestión de Tiempo)',
      'The Holiday (El Descanso)',
      'Klaus',
      'Love Actually',
      'Chef: La receta de la felicidad',
      'Medianoche en París',
      'Mi Pobre Angelito (Home Alone)',
      ' Gran Hotel Budapest'.trim(),
    ],
  },
  bebida_piqueo: {
    key: 'bebida_piqueo',
    emoji: '🍷',
    label: 'Bebida o piqueo',
    items: [
      'Vino tinto y tabla de quesos',
      'Chocolate caliente con pan tostado',
      'Cóctel fresco hecho en casa',
      'Piqueo de jamón, aceitunas y frutos secos',
      'Espumante frío para brindar por el 2027',
      'Tapas caseras con buena música',
      'Té chai caliente con galletas',
      'Pedir nuestro postre favorito',
    ],
  },
  plan_navidad: {
    key: 'plan_navidad',
    emoji: '✨',
    label: 'Plan de Fin de Año',
    items: [
      'Desayuno lento sin alarmas y buen café',
      'Caminata larga sin celular por el parque',
      'Armar juntos la playlist del 2027',
      'Imprimir nuestras 5 fotos favoritas del 2026',
      'Llamada con calma a la familia',
      'Tarde de sofá, manta y película',
      'Cocinar una receta nueva los dos',
      'Escribir una nota para abrir al cierre del 2027',
    ],
  },
  pregunta: {
    key: 'pregunta',
    emoji: '💬',
    label: 'Pregunta de pareja',
    items: [
      '¿Qué momento del 2026 repetirías tal cual?',
      'Si nos regalaran 48 horas libres sin pendientes, ¿qué haríamos?',
      '¿Qué detalle cotidiano mío te gusta más?',
      '¿Qué cita pendiente queremos cumplir sí o sí en 2027?',
      '¿Qué canción te recuerda inmediatamente a este año juntos?',
      '¿Qué manía mía te da risa pero en el fondo te encanta?',
      'Dime tres cosas que te gustaron de cómo hicimos equipo este año',
      '¿Cómo nos imaginas brindando en diciembre del 2027?',
    ],
  },
};

export const DEFAULT_TRIVIA_QUESTIONS: TriviaQuestion[] = [
  {
    id: 'triv-1',
    prompt: 'Después de una semana pesada de trabajo, ¿cuál es el primer antojo de comida?',
    isSample: true,
  },
  {
    id: 'triv-2',
    prompt: 'Un domingo libre sin planes: ¿a qué hora nos levantamos y qué hacemos primero?',
    isSample: true,
  },
  {
    id: 'triv-3',
    prompt: 'En un viaje largo en carro o avión, ¿quién se duerme primero y quién elige la música?',
    isSample: true,
  },
  {
    id: 'triv-4',
    prompt: '¿Qué detalle de la casa nos saca una discusión rápida pero nos da risa a los cinco minutos?',
    isSample: true,
  },
  {
    id: 'triv-5',
    prompt: '¿Cuál es el gusto culposo de comida o serie del otro?',
    isSample: true,
  },
  {
    id: 'triv-6',
    prompt: 'Con un ingreso extra inesperado hoy, ¿en qué lo gastaríamos primero fuera de ahorros?',
    isSample: true,
  },
  {
    id: 'triv-7',
    prompt: '¿Cuál fue el mejor café, almuerzo o cena que compartimos en todo el 2026?',
    isSample: true,
  },
  {
    id: 'triv-8',
    prompt: '¿Qué frase típica repite el otro cuando estamos saliendo apurados de casa?',
    isSample: true,
  },
  {
    id: 'triv-9',
    prompt: 'Antojo ideal de invierno: ¿chocolate caliente, tabla de quesos con vino o algo dulce al horno?',
    isSample: true,
  },
  {
    id: 'triv-10',
    prompt: '¿Qué hábito sano nos cuesta más sostener pero sabemos que nos haría muy bien en 2027?',
    isSample: true,
  },
  {
    id: 'triv-11',
    prompt: 'Si pudiéramos viajar mañana mismo a cualquier lugar del mundo, ¿a dónde iríamos?',
    isSample: true,
  },
  {
    id: 'triv-12',
    prompt: '¿Qué es lo que más ilusión nos hace vivir juntos en 2027?',
    isSample: true,
  },
];

export function createEmptyMonthAnchors(): Record<MonthIndex, MonthAnchor> {
  const anchors = {} as Record<MonthIndex, MonthAnchor>;
  for (const m of ALL_MONTHS) {
    anchors[m] = { month: m, label: '', isSpecial: false };
  }
  return anchors;
}

export function createDefaultMonthAnchors(): Record<MonthIndex, MonthAnchor> {
  const anchors = createEmptyMonthAnchors();
  anchors[1] = {
    month: 1,
    label: 'Finde largo de febrero',
    isSpecial: true,
    isSample: true,
  };
  anchors[4] = {
    month: 4,
    label: 'Cumpleaños en familia',
    isSpecial: true,
    isSample: true,
  };
  anchors[6] = {
    month: 6,
    label: 'Semana de aniversario',
    isSpecial: true,
    isSample: true,
  };
  anchors[11] = {
    month: 11,
    label: 'Fiestas y cierre de año',
    isSpecial: true,
    isSample: true,
  };
  return anchors;
}

export function createDefaultPlanState(): PlanState {
  return {
    schemaVersion: 1,
    updatedAt: new Date().toISOString(),
    envelopeOpened: false,
    coupleNames: [...DEFAULT_COUPLE_NAMES] as [string, string],
    recap: {
      awards: {
        bestTrip: {
          title: 'Roadtrip de cuatro días por la costa',
          detail: 'Salir temprano con café, parar en miradores sin apuro y desconectar del celular.',
          isSample: true,
        },
        bestFood: {
          title: 'La trattoria del barrio un viernes de lluvia',
          detail: 'Pasta casera, una copa de tinto y dos horas conversando sin mirar el reloj.',
          isSample: true,
        },
        funniestMoment: {
          title: 'Perder el tren por diez segundos',
          detail: 'Terminamos almorzando increíble en un pueblito que ni figuraba en nuestro mapa.',
          isSample: true,
        },
        biggestPride: {
          title: 'Armar nuestro hogar y hacer equipo todo el año',
          detail: 'Acompañarnos en los meses intensos de trabajo y celebrar cada paso juntos.',
          isSample: true,
        },
      },
      moments: [
        {
          id: 'sample-mom-1',
          month: 0,
          title: 'Año Nuevo frente al mar',
          note: '',
          suggestedBy: 'Los dos',
          isSample: true,
        },
        {
          id: 'sample-mom-2',
          month: 1,
          title: 'Finde de cabaña y caminatas en el bosque',
          note: '',
          suggestedBy: 'Anita',
          isSample: true,
        },
        {
          id: 'sample-mom-3',
          month: 2,
          title: 'Concierto en vivo de nuestra banda favorita',
          note: '',
          suggestedBy: 'Gonza',
          isSample: true,
        },
        {
          id: 'sample-mom-4',
          month: 3,
          title: 'Mudanza y primera noche en casa nueva',
          note: 'Cajas por todos lados y cena improvisada en el piso de la sala.',
          suggestedBy: 'Los dos',
          isSample: true,
        },
        {
          id: 'sample-mom-5',
          month: 5,
          title: 'Almuerzo largo en casa con amigos',
          note: '',
          suggestedBy: 'Los dos',
          isSample: true,
        },
        {
          id: 'sample-mom-6',
          month: 6,
          title: 'Vacaciones de mitad de año en Oaxaca',
          note: 'Mercados locales, caminatas largas y cero correos de trabajo.',
          suggestedBy: 'Los dos',
          isSample: true,
        },
        {
          id: 'sample-mom-7',
          month: 7,
          title: 'Cruzar la meta de los 15K del domingo',
          note: '',
          suggestedBy: 'Gonza',
          isSample: true,
        },
        {
          id: 'sample-mom-8',
          month: 8,
          title: 'Cierre de proyecto grande en el trabajo',
          note: '',
          suggestedBy: 'Anita',
          isSample: true,
        },
        {
          id: 'sample-mom-9',
          month: 8,
          title: 'Escapada sorpresa a la montaña',
          note: '',
          suggestedBy: 'Los dos',
          isSample: true,
        },
        {
          id: 'sample-mom-10',
          month: 11,
          title: 'Cena de fin de año con toda la familia',
          note: '',
          suggestedBy: 'Los dos',
          isSample: true,
        },
      ],
      reflections: {
        grateful:
          '- Tener salud nosotros y nuestras familias\n- El hogar tranquilo que fuimos armando este año\n- Habernos apoyado de cerca en cambios importantes de trabajo\n- Los viajes cortos y las sobremesas con amigos',
        learned:
          '- Conversar a tiempo ahorra cualquier malentendido\n- Proteger espacios sin pantallas cambia la energía de la semana\n- Planificar con calma nos deja disfrutar mucho más\n- Celebrar los avances chicos también importa',
        leaveBehind:
          '- Llevar pendientes de trabajo a la hora de la cena\n- Postergar chequeos médicos y horas de sueño\n- Estresarnos por cosas que no dependen de nosotros',
        isSample: true,
      },
    },
    goals: [
      {
        id: 'sample-goal-1',
        category: 'personal_chamba',
        title: 'Liderar un proyecto de alto impacto en el primer semestre',
        firstStep: 'Alinear dos objetivos claros en enero y revisar avances cada viernes.',
        owner: 'Anita',
        priority: 'clave',
        quarter: 'Q1',
        completed: false,
        order: 0,
        isSample: true,
      },
      {
        id: 'sample-goal-2',
        category: 'personal_chamba',
        title: 'Completar programa práctico de inteligencia artificial y producto',
        firstStep: 'Bloquear dos sesiones de 90 minutos por semana en el calendario.',
        owner: 'Gonza',
        priority: 'importante',
        quarter: 'Q2',
        completed: false,
        order: 1,
        isSample: true,
      },
      {
        id: 'sample-goal-3',
        category: 'salud',
        title: 'Sostener entrenamiento de fuerza y cardio 3 veces por semana',
        firstStep: 'Dejar lunes, miércoles y sábado fijos desde la primera semana de enero.',
        owner: 'Los dos',
        priority: 'clave',
        quarter: 'Todo el año',
        completed: false,
        order: 0,
        isSample: true,
      },
      {
        id: 'sample-goal-4',
        category: 'salud',
        title: 'Hacer chequeos médicos anuales y cuidar rutina de sueño',
        firstStep: 'Agendar citas en enero y soltar pantallas a las 10:30 pm entre semana.',
        owner: 'Los dos',
        priority: 'clave',
        quarter: 'Q1',
        completed: false,
        order: 1,
        isSample: true,
      },
      {
        id: 'sample-goal-5',
        category: 'relacion',
        title: 'Una noche de cita semanal sin celulares',
        firstStep: 'Reservar los jueves por la noche y turnarnos cada semana para elegir el plan.',
        owner: 'Los dos',
        priority: 'clave',
        quarter: 'Todo el año',
        completed: false,
        order: 0,
        isSample: true,
      },
      {
        id: 'sample-goal-6',
        category: 'relacion',
        title: 'Hacer una escapada corta de fin de semana cada trimestre',
        firstStep: 'Elegir destino y bloquear fechas con un mes de anticipación cada trimestre.',
        owner: 'Los dos',
        priority: 'importante',
        quarter: 'Todo el año',
        completed: false,
        order: 1,
        isSample: true,
      },
      {
        id: 'sample-goal-7',
        category: 'familia',
        title: 'Organizar dos visitas largas para compartir con nuestros papás',
        firstStep: 'Definir fechas de mayo y diciembre en enero para comprar pasajes con calma.',
        owner: 'Los dos',
        priority: 'clave',
        quarter: 'Todo el año',
        completed: false,
        order: 0,
        isSample: true,
      },
      {
        id: 'sample-goal-8',
        category: 'familia',
        title: 'Terminar de armar el rincón de lectura y plantas en casa',
        firstStep: 'Definir lista de compras y presupuesto máximo antes de marzo.',
        owner: 'Los dos',
        priority: 'ojala',
        quarter: 'Q2',
        completed: false,
        order: 1,
        isSample: true,
      },
      {
        id: 'sample-goal-9',
        category: 'social',
        title: 'Recibir amigos a cenar o tomar café en casa una vez al mes',
        firstStep: 'Poner fecha al encuentro apenas arranca la primera semana de cada mes.',
        owner: 'Anita',
        priority: 'importante',
        quarter: 'Todo el año',
        completed: false,
        order: 0,
        isSample: true,
      },
      {
        id: 'sample-goal-10',
        category: 'social',
        title: 'Sumarnos a un club deportivo o comunidad local',
        firstStep: 'Probar dos grupos de running o deporte durante enero.',
        owner: 'Gonza',
        priority: 'importante',
        quarter: 'Q1',
        completed: false,
        order: 1,
        isSample: true,
      },
      {
        id: 'sample-goal-11',
        category: 'finanzas',
        title: 'Ahorrar monto fijo automático apenas entra el sueldo',
        firstStep: 'Programar transferencia automática el día 1 de cada mes a la cuenta de ahorros.',
        owner: 'Los dos',
        priority: 'clave',
        quarter: 'Todo el año',
        completed: false,
        order: 0,
        isSample: true,
      },
      {
        id: 'sample-goal-12',
        category: 'finanzas',
        title: 'Revisión mensual de 30 minutos de gastos y fondo de viajes',
        firstStep: 'Hacer cierre rápido con café el último domingo de cada mes.',
        owner: 'Los dos',
        priority: 'importante',
        quarter: 'Todo el año',
        completed: false,
        order: 1,
        isSample: true,
      },
    ],
    trips: [
      {
        id: 'sample-trip-1',
        destination: 'Ruta del Vino',
        months: [1],
        dateRange: '12–15 Feb',
        travelers: 'Los dos',
        days: 4,
        type: 'Escapada finde',
        budgetUsd: 950,
        status: 'confirmado',
        notes: 'Salir viernes temprano y reservar almuerzo en viñedo para el sábado.',
        isSample: true,
      },
      {
        id: 'sample-trip-2',
        destination: 'Cabaña en la montaña',
        months: [3],
        dateRange: '16–18 Abr',
        travelers: 'Los dos',
        days: 3,
        type: 'Escapada finde',
        budgetUsd: 650,
        status: 'evaluacion',
        notes: 'Fin de semana tranquilo de chimenea, libros y caminatas largas.',
        isSample: true,
      },
      {
        id: 'sample-trip-3',
        destination: 'Visita familiar',
        months: [4],
        dateRange: '14–18 May',
        travelers: 'Anita',
        days: 5,
        type: 'Visita familiar',
        budgetUsd: 900,
        status: 'confirmado',
        notes: 'Celebración de cumpleaños familiar el sábado y almuerzo del domingo.',
        isSample: true,
      },
      {
        id: 'sample-trip-4',
        destination: 'Playas del Caribe · Aniversario',
        months: [6],
        dateRange: '8–13 Jul',
        travelers: 'Los dos',
        days: 6,
        type: 'Playa / Relax',
        budgetUsd: 2400,
        status: 'confirmado',
        notes: 'Viaje de aniversario frente al mar. Comprar vuelos antes de fines de marzo.',
        isSample: true,
      },
      {
        id: 'sample-trip-5',
        destination: 'Escapada con amigos',
        months: [7],
        dateRange: '20–22 Ago',
        travelers: 'Gonza',
        days: 3,
        type: 'Escapada finde',
        budgetUsd: 700,
        status: 'evaluacion',
        notes: 'Confirmar grupo completo y alojamiento antes de junio.',
        isSample: true,
      },
      {
        id: 'sample-trip-6',
        destination: 'Parques Nacionales en ruta',
        months: [8],
        dateRange: '3–6 Sep',
        travelers: 'Los dos',
        days: 4,
        type: 'Viaje grande',
        budgetUsd: 1350,
        status: 'evaluacion',
        notes: 'Aprovechar el fin de semana largo de septiembre para hacer rutas de trekking.',
        isSample: true,
      },
      {
        id: 'sample-trip-7',
        destination: 'Japón en otoño',
        months: [9],
        dateRange: '10–22 Oct',
        travelers: 'Los dos',
        days: 12,
        type: 'Viaje grande',
        budgetUsd: 5200,
        status: 'suenos',
        notes: 'Gran viaje soñado para revisar millas acumuladas y días disponibles.',
        isSample: true,
      },
      {
        id: 'sample-trip-8',
        destination: 'Fiestas de fin de año en familia',
        months: [11],
        dateRange: '22–30 Dic',
        travelers: 'Los dos',
        days: 9,
        type: 'Visita familiar',
        budgetUsd: 1600,
        status: 'confirmado',
        notes: 'Cerrar el año compartiendo con toda la familia reunida.',
        isSample: true,
      },
    ],
    monthAnchors: createDefaultMonthAnchors(),
    wishes: [
      {
        id: 'sample-wish-1',
        text: 'Mucha salud, calma y risas compartidas durante todo el 2027.',
        author: 'Los dos',
        category: 'Salud',
        createdAt: '2026-12-25',
        x: 32,
        y: 66,
        rotation: -14,
        scale: 1.04,
        isSample: true,
      },
      {
        id: 'sample-wish-2',
        text: 'Cumplir nuestro viaje de aniversario frente al mar sin mirar el correo.',
        author: 'Los dos',
        category: 'Viajes',
        createdAt: '2026-12-25',
        x: 64,
        y: 72,
        rotation: 12,
        scale: 1.0,
        isSample: true,
      },
      {
        id: 'sample-wish-3',
        text: 'Crecer en el trabajo cuidando siempre nuestras noches tranquilos en casa.',
        author: 'Anita',
        category: 'Chamba',
        createdAt: '2026-12-25',
        x: 49,
        y: 55,
        rotation: 7,
        scale: 0.97,
        isSample: true,
      },
      {
        id: 'sample-wish-4',
        text: 'Cerrar diciembre habiendo superado nuestra meta anual de ahorro.',
        author: 'Gonza',
        category: 'Depa & Hogar',
        createdAt: '2026-12-25',
        x: 39,
        y: 43,
        rotation: -8,
        scale: 0.95,
        isSample: true,
      },
      {
        id: 'sample-wish-5',
        text: 'Más domingos lentos con amigos, buena comida y sobremesas largas.',
        author: 'Los dos',
        category: 'Amor',
        createdAt: '2026-12-25',
        x: 61,
        y: 47,
        rotation: 4,
        scale: 1.02,
        isSample: true,
      },
      {
        id: 'sample-wish-6',
        text: 'Animarnos a ponerle fecha a ese viaje grande de nuestra lista de sueños.',
        author: 'Los dos',
        category: 'Sueño loco',
        createdAt: '2026-12-25',
        x: 29,
        y: 54,
        rotation: -5,
        scale: 1.06,
        isSample: true,
      },
    ],
    ruletaDecks: DEFAULT_RULETA_DECKS,
    triviaQuestions: DEFAULT_TRIVIA_QUESTIONS,
    triviaSession: {
      currentIndex: 0,
      records: {},
      finished: false,
    },
    ambiente: {
      snowEnabled: true,
      fireplaceEnabled: false,
      chimesEnabled: false,
      volume: 0.45,
      muted: false,
      fogataMode: false,
    },
  };
}

export function hasSampleData(state: PlanState): boolean {
  const awardsSample = Object.values(state.recap.awards).some((a) => a.isSample);
  const momentsSample = state.recap.moments.some((m) => m.isSample);
  const reflectionsSample = Boolean(state.recap.reflections.isSample);
  const goalsSample = state.goals.some((g) => g.isSample);
  const tripsSample = state.trips.some((t) => t.isSample);
  const anchorsSample = Object.values(state.monthAnchors).some((a) => a.isSample);
  const wishesSample = state.wishes.some((w) => w.isSample);
  return (
    awardsSample ||
    momentsSample ||
    reflectionsSample ||
    goalsSample ||
    tripsSample ||
    anchorsSample ||
    wishesSample
  );
}

export function clearSampleData(state: PlanState): PlanState {
  const cleanedAwards = { ...state.recap.awards };
  (Object.keys(cleanedAwards) as AwardKey[]).forEach((key) => {
    if (cleanedAwards[key].isSample) {
      cleanedAwards[key] = { title: '', detail: '', isSample: false };
    }
  });

  const cleanedAnchors = { ...state.monthAnchors };
  ALL_MONTHS.forEach((m) => {
    if (cleanedAnchors[m]?.isSample) {
      cleanedAnchors[m] = { month: m, label: '', isSpecial: false };
    }
  });

  return {
    ...state,
    updatedAt: new Date().toISOString(),
    recap: {
      awards: cleanedAwards,
      moments: state.recap.moments.filter((m) => !m.isSample),
      reflections: state.recap.reflections.isSample
        ? { grateful: '', learned: '', leaveBehind: '', isSample: false }
        : state.recap.reflections,
    },
    goals: state.goals.filter((g) => !g.isSample),
    trips: state.trips.filter((t) => !t.isSample),
    monthAnchors: cleanedAnchors,
    wishes: state.wishes.filter((w) => !w.isSample),
  };
}

export function generateId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export function formatMonthsList(months: MonthIndex[]): string {
  if (!months.length) return 'Por definir';
  const sorted = [...months].sort((a, b) => a - b);
  return sorted.map((m) => MONTHS_SHORT[m]).join(' – ');
}
