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
  TripStatus,
  TripType,
  WishCategory,
} from '../types/plan';

export const STORAGE_KEY = 'navidad-2026-plan-2027-v2';
export const LEGACY_STORAGE_KEYS = [
  'navidad-2026-plan-2027-v1',
  'nochebuena-2026-plan-2027-v1',
];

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
    placeholderTitle: 'Destino o escapada',
    placeholderDetail: 'Detalle breve',
  },
  bestFood: {
    emoji: '🍽️',
    label: 'Mejor comida juntos',
    placeholderTitle: 'Restaurante, plato o cena',
    placeholderDetail: 'Qué lo hizo memorable',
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
    label: 'Personal & Chamba',
    subtitle: 'Proyectos, carrera y aprendizaje.',
  },
  {
    key: 'salud',
    emoji: '💪',
    label: 'Salud',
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
    label: 'Familia',
    subtitle: 'Tiempo con papás y planes familiares 2027.',
  },
  {
    key: 'social',
    emoji: '🥂',
    label: 'Social & Amigos',
    subtitle: 'Comunidad en la Bay, juntas y hostear en el depa.',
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
    label: 'Película navideña',
    items: [
      'Mi Pobre Angelito',
      'Love Actually',
      'The Holiday',
      'Klaus',
      'El Grinch',
      'Elf',
      'Die Hard',
      'El Expreso Polar',
    ],
  },
  bebida_piqueo: {
    key: 'bebida_piqueo',
    emoji: '🍷',
    label: 'Bebida o piqueo',
    items: [
      'Vino tinto + tabla de quesos',
      'Chocolate caliente con panetón',
      'Chilcano de pisco',
      'Piqueo de jamón, aceitunas y pan',
      'Espumante frío',
      'Sánguche de pavo con ají amarillo',
      'Té chai con galletas',
      'Postre del depa',
    ],
  },
  plan_navidad: {
    key: 'plan_navidad',
    emoji: '🎄',
    label: 'Plan de Navidad / 25',
    items: [
      'Desayuno el 25: recalentado y café',
      'Caminata sin celular por el parque',
      'Armar playlist del 2027',
      'Fotos juntos junto al árbol',
      'Llamada larga con la familia',
      'Tarde de película en el sofá',
      'Cocinar una receta nueva el 25',
      'Escribir una nota para Navidad 2027',
    ],
  },
  pregunta: {
    key: 'pregunta',
    emoji: '💬',
    label: 'Pregunta de pareja',
    items: [
      '¿Qué momento del 2026 repetirías tal cual?',
      'Si tuviéramos 48 horas libres sin pendientes, ¿qué haríamos?',
      '¿Qué detalle mío te gusta más del día a día?',
      '¿Qué cita pendiente deberíamos hacer en 2027?',
      '¿Qué canción te recuerda a nosotros?',
      '¿Qué manía mía te da risa?',
      '¿Qué fue lo que más admiraste de cómo manejamos este año?',
      '¿Cómo nos imaginas cerrando el 2027?',
    ],
  },
};

export const DEFAULT_TRIVIA_QUESTIONS = [
  {
    id: 'triv-1',
    prompt: 'Después de una semana pesada de chamba, ¿cuál es el primer antojo de comida?',
    isSample: true,
  },
  {
    id: 'triv-2',
    prompt: 'Un domingo sin planes: ¿a qué hora nos levantamos y qué hacemos primero?',
    isSample: true,
  },
  {
    id: 'triv-3',
    prompt: 'En un viaje largo en carro o avión, ¿quién se duerme primero y quién elige la música?',
    isSample: true,
  },
  {
    id: 'triv-4',
    prompt: '¿Qué detalle del depa siempre genera la misma discusión rápida?',
    isSample: true,
  },
  {
    id: 'triv-5',
    prompt: '¿Cuál es el gusto culposo de comida o serie del otro?',
    isSample: true,
  },
  {
    id: 'triv-6',
    prompt: 'Con un ingreso extra hoy, ¿en qué lo gastaríamos primero fuera de ahorros?',
    isSample: true,
  },
  {
    id: 'triv-7',
    prompt: '¿Cuál fue el mejor café, almuerzo o cena que tuvimos en 2026?',
    isSample: true,
  },
  {
    id: 'triv-8',
    prompt: '¿Qué frase repite siempre el otro cuando estamos saliendo tarde del depa?',
    isSample: true,
  },
  {
    id: 'triv-9',
    prompt: 'Panetón en Navidad: ¿con mantequilla, tostado, solo o con chocolate?',
    isSample: true,
  },
  {
    id: 'triv-10',
    prompt: '¿Qué hábito sano nos cuesta más mantener pero vale la pena en 2027?',
    isSample: true,
  },
  {
    id: 'triv-11',
    prompt: 'Si pudiéramos viajar hoy mismo a cualquier lugar, ¿a dónde iríamos?',
    isSample: true,
  },
  {
    id: 'triv-12',
    prompt: '¿Qué es lo que más ganas tenemos de vivir juntos en 2027?',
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
  anchors[0] = {
    month: 0,
    label: 'Papás y suegros en SF (hasta 10 Ene)',
    isSpecial: true,
    isSample: false,
  };
  anchors[1] = {
    month: 1,
    label: 'Mariana en SF (desde 19 Feb)',
    isSpecial: true,
    isSample: false,
  };
  anchors[2] = {
    month: 2,
    label: 'Mariana en SF (hasta 3 Mar)',
    isSpecial: true,
    isSample: false,
  };
  anchors[4] = {
    month: 4,
    label: 'Diego y Micaela en SF (8–13 May)',
    isSpecial: true,
    isSample: false,
  };
  anchors[6] = {
    month: 6,
    label: 'Aniversario · 100 años Papá',
    isSpecial: true,
    isSample: false,
  };
  anchors[11] = {
    month: 11,
    label: 'Matri Chino · Navidad en Lima',
    isSpecial: true,
    isSample: false,
  };
  return anchors;
}

export function createDefaultPlanState(): PlanState {
  return {
    schemaVersion: 1,
    updatedAt: new Date().toISOString(),
    envelopeOpened: false,
    recap: {
      awards: {
        bestTrip: {
          title: 'Escapada de finde fuera de la ciudad',
          detail: 'Caminatas, buena comida y desconexión.',
          isSample: true,
        },
        bestFood: {
          title: 'Cena en el depa con vinito y piqueos',
          detail: 'Quesos, buena música y sobremesa larga.',
          isSample: true,
        },
        funniestMoment: {
          title: 'Cambio de planes improvisado',
          detail: 'Nada salió según la ruta y terminó siendo mejor.',
          isSample: true,
        },
        biggestPride: {
          title: 'El equipo que hicimos este año',
          detail: 'Apoyo constante en la chamba y en lo personal.',
          isSample: true,
        },
      },
      moments: [
        {
          id: 'mom-1',
          month: 1,
          title: 'Atardecer frente al mar',
          note: 'Tarde libre sin celular.',
          suggestedBy: 'Los dos',
          isSample: true,
        },
        {
          id: 'mom-2',
          month: 5,
          title: 'Almuerzo familiar',
          note: 'Buena sobremesa y fotos juntos.',
          suggestedBy: 'Anita',
          isSample: true,
        },
        {
          id: 'mom-3',
          month: 9,
          title: 'Hito importante en la chamba',
          note: 'Cena de celebración en el depa.',
          suggestedBy: 'Gonza',
          isSample: true,
        },
      ],
      reflections: {
        grateful: 'La salud, nuestro depa, la familia y tener estabilidad en el año.',
        learned: 'Planificar con calma y respetar los tiempos de descanso funciona mejor.',
        leaveBehind: 'El estrés innecesario y postergar temas de salud.',
        isSample: true,
      },
    },
    goals: [
      {
        id: 'goal-1',
        category: 'personal_chamba',
        title: 'Avanzar en los proyectos principales de chamba',
        firstStep: 'Definir dos hitos concretos del Q1 y revisarlos el primer domingo de cada mes.',
        owner: 'Los dos',
        priority: 'clave',
        quarter: 'Q1',
        completed: false,
        order: 0,
        isSample: true,
      },
      {
        id: 'goal-2',
        category: 'salud',
        title: 'Sostener rutina de ejercicio y chequeo médico anual',
        firstStep: 'Agendar chequeos en enero y entrenar 3 veces por semana.',
        owner: 'Los dos',
        priority: 'clave',
        quarter: 'Todo el año',
        completed: false,
        order: 0,
        isSample: true,
      },
      {
        id: 'goal-3',
        category: 'relacion',
        title: 'Una cita al mes sin celulares',
        firstStep: 'Bloquear el último viernes de cada mes para cenar o salir.',
        owner: 'Los dos',
        priority: 'clave',
        quarter: 'Todo el año',
        completed: false,
        order: 0,
        isSample: true,
      },
      {
        id: 'goal-4',
        category: 'familia',
        title: 'Organizar visitas con papás y planes familiares del 2027',
        firstStep: 'Definir en enero las fechas clave del año.',
        owner: 'Los dos',
        priority: 'importante',
        quarter: 'Q2',
        completed: false,
        order: 0,
        isSample: true,
      },
      {
        id: 'goal-5',
        category: 'finanzas',
        title: 'Cumplir meta de ahorros 2027 y fondo para viajes y carro',
        firstStep: 'Revisión mensual de 30 minutos el primer finde de cada mes.',
        owner: 'Los dos',
        priority: 'clave',
        quarter: 'Todo el año',
        completed: false,
        order: 0,
        isSample: true,
      },
    ],
    trips: [
      {
        id: 'trip-nj-feb',
        destination: 'New Jersey',
        months: [1],
        dateRange: '11–15 Feb',
        travelers: 'Los dos',
        days: 4,
        type: 'Escapada finde',
        budgetUsd: 0,
        status: 'confirmado',
        notes: 'Salen jue 11 en la noche · Regreso lun 15 (feriado).',
        isSample: false,
      },
      {
        id: 'trip-almuercenitas-mar',
        destination: 'Viaje con Almuercenitas',
        months: [2],
        dateRange: '12–14 Mar',
        travelers: 'Gonza',
        days: 3,
        type: 'Escapada finde',
        budgetUsd: 0,
        status: 'evaluacion',
        notes: 'Tentativo · Solo Gonza.',
        isSample: false,
      },
      {
        id: 'trip-lima-may',
        destination: 'Lima · Matri primo Alejandro',
        months: [4],
        dateRange: '19–23 May',
        travelers: 'Anita',
        days: 5,
        type: 'Visita familiar',
        budgetUsd: 0,
        status: 'confirmado',
        notes: 'Matri primo Alejandro el sáb 22 May.',
        isSample: false,
      },
      {
        id: 'trip-lima-jul',
        destination: 'Lima · Fiesta 100 años Papá',
        months: [6],
        dateRange: '1–5 Jul',
        travelers: 'Anita',
        days: 5,
        type: 'Visita familiar',
        budgetUsd: 0,
        status: 'confirmado',
        notes: 'Fiesta 100 años Papá el sáb 3 Jul.',
        isSample: false,
      },
      {
        id: 'trip-hawaii-jul',
        destination: 'Hawaii · Aniversario',
        months: [6],
        dateRange: '9–12 Jul',
        travelers: 'Los dos',
        days: 4,
        type: 'Playa / Relax',
        budgetUsd: 0,
        status: 'confirmado',
        notes: 'Viaje de aniversario Anita & Gonza.',
        isSample: false,
      },
      {
        id: 'trip-lima-nov',
        destination: 'Lima (Noviembre)',
        months: [10],
        dateRange: '17–21 Nov',
        travelers: 'Anita',
        days: 5,
        type: 'Visita familiar',
        budgetUsd: 0,
        status: 'confirmado',
        notes: 'Anita confirmada · Gonza por confirmar.',
        isSample: false,
      },
      {
        id: 'trip-lima-dic-gonza',
        destination: 'Lima · WFA + Matri Chino',
        months: [11],
        dateRange: '13 Dic – 9 Ene',
        travelers: 'Gonza',
        days: 28,
        type: 'Visita familiar',
        budgetUsd: 0,
        status: 'confirmado',
        notes: '4 semanas work from anywhere · Matri Chino 17–18 Dic (solo Gonza).',
        isSample: false,
      },
      {
        id: 'trip-lima-dic-anita',
        destination: 'Navidad en Lima (Anita)',
        months: [11],
        dateRange: '20 Dic – 2 Ene',
        travelers: 'Anita',
        days: 14,
        type: 'Visita familiar',
        budgetUsd: 0,
        status: 'evaluacion',
        notes: 'Anita por confirmar (coincide con WFA de Gonza en Lima).',
        isSample: false,
      },
    ],
    monthAnchors: createDefaultMonthAnchors(),
    wishes: [
      {
        id: 'wish-1',
        text: 'Salud, tranquilidad y más tiempo de calidad juntos.',
        author: 'Los dos',
        category: 'Amor',
        createdAt: '2026-12-24',
        x: 34,
        y: 66,
        rotation: -14,
        scale: 1.05,
        isSample: true,
      },
      {
        id: 'wish-2',
        text: 'Concretar ese viaje pendiente del que venimos hablando.',
        author: 'Anita',
        category: 'Viajes',
        createdAt: '2026-12-24',
        x: 62,
        y: 72,
        rotation: 12,
        scale: 1.0,
        isSample: true,
      },
      {
        id: 'wish-3',
        text: 'Acompañar de cerca a nuestra familia y celebrar buenas noticias en 2027.',
        author: 'Gonza',
        category: 'Familia',
        createdAt: '2026-12-24',
        x: 48,
        y: 52,
        rotation: 6,
        scale: 0.96,
        isSample: true,
      },
      {
        id: 'wish-4',
        text: 'Crecimiento en la chamba con buen balance de tiempo libre.',
        author: 'Los dos',
        category: 'Chamba',
        createdAt: '2026-12-24',
        x: 38,
        y: 42,
        rotation: -8,
        scale: 0.92,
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
