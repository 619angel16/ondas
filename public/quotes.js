// Frases para el modo Frases. Citas breves de autores clásicos o de dominio público
// (traducidas al español) y pausas de respiración propias de Ondas.
// modes: en qué modos aparece cada frase.

const ALL = ['focus', 'relax', 'meditate', 'sleep'];
const Q = (text, author, modes = ALL) => ({ text, author, modes });

export const QUOTES = [
  // Concentración
  Q('No es que tengamos poco tiempo, sino que perdemos mucho.', 'Séneca', ['focus']),
  Q('Ningún viento es favorable para quien no sabe a qué puerto se dirige.', 'Séneca', ['focus']),
  Q('Mientras enseñamos, aprendemos.', 'Séneca', ['focus']),
  Q('Un viaje de mil millas comienza con un solo paso.', 'Lao Tse', ['focus', 'meditate']),
  Q('Caminante, no hay camino, se hace camino al andar.', 'Antonio Machado', ['focus', 'relax']),
  Q('Hoy es siempre todavía.', 'Antonio Machado', ['focus', 'relax']),
  Q('Todo hombre puede ser, si se lo propone, escultor de su propio cerebro.', 'Santiago Ramón y Cajal', ['focus']),
  Q('El genio es un uno por ciento de inspiración y un noventa y nueve por ciento de transpiración.', 'Thomas A. Edison', ['focus']),
  Q('La imaginación es más importante que el conocimiento.', 'Albert Einstein', ['focus']),
  Q('Lo mejor es enemigo de lo bueno.', 'Voltaire', ['focus']),
  Q('La gota horada la piedra.', 'Ovidio', ['focus']),
  Q('Poco a poco se va lejos.', 'Refrán popular', ['focus', 'relax']),
  Q('Vísteme despacio, que tengo prisa.', 'Refrán popular', ['focus']),
  Q('La atención es la forma más rara y pura de generosidad.', 'Simone Weil', ['focus', 'meditate']),
  Q('Quien tiene un porqué para vivir puede soportar casi cualquier cómo.', 'Friedrich Nietzsche', ['focus']),
  Q('Una sola tarea. Cierra lo demás y empieza por el primer paso.', 'Ondas', ['focus']),
  Q('Cuando notes que te distraes, vuelve a la tarea sin juzgarte.', 'Ondas', ['focus']),

  // Relajación y meditación
  Q('No son las cosas las que nos perturban, sino las opiniones que tenemos de ellas.', 'Epicteto', ['relax', 'meditate']),
  Q('Quien conquista a otros es fuerte; quien se conquista a sí mismo es poderoso.', 'Lao Tse', ['meditate', 'focus']),
  Q('Conócete a ti mismo.', 'Inscripción del templo de Delfos', ['meditate']),
  Q('Todo fluye, nada permanece.', 'Heráclito', ['relax', 'meditate']),
  Q('Nada en la vida debe ser temido, solamente comprendido.', 'Marie Curie', ['relax', 'focus']),
  Q('Haz cada acto de tu vida como si fuera el último.', 'Marco Aurelio', ['meditate', 'focus']),
  Q('Inhala en cuatro tiempos. Retén en cuatro. Exhala en seis.', 'Ondas', ['meditate', 'relax', 'sleep']),
  Q('Suelta los hombros. Afloja la mandíbula. Deja que la respiración se haga sola.', 'Ondas', ['relax', 'meditate', 'sleep']),
  Q('Observa un pensamiento como una nube: llega, pasa y se va.', 'Ondas', ['meditate', 'relax']),
  Q('No tienes que hacer nada ahora. Solo estar aquí.', 'Ondas', ['relax', 'meditate']),

  // Sueño
  Q('El sueño es la cadena de oro que ata la salud y nuestros cuerpos.', 'Thomas Dekker', ['sleep']),
  Q('Mañana será otro día.', 'Refrán popular', ['sleep', 'relax']),
  Q('Lo que hoy no se pudo hacer, esperará. Ahora toca descansar.', 'Ondas', ['sleep']),
  Q('Recorre tu cuerpo de los pies a la cabeza y deja que cada parte pese un poco más.', 'Ondas', ['sleep']),
  Q('Cada exhalación, un poco más lenta que la anterior.', 'Ondas', ['sleep', 'meditate']),
];

export const quotesForMode = (mode) => QUOTES.filter((q) => q.modes.includes(mode));
