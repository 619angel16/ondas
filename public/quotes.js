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

  // ---- Ampliación ----
  // Concentración
  Q('Dadme un punto de apoyo y moveré el mundo.', 'Arquímedes', ['focus']),
  Q('Apresúrate despacio.', 'Augusto', ['focus']),
  Q('Divide cada dificultad en tantas partes como sea posible para resolverla mejor.', 'René Descartes', ['focus']),
  Q('La diligencia es madre de la buena ventura.', 'Miguel de Cervantes', ['focus']),
  Q('El que lee mucho y anda mucho, ve mucho y sabe mucho.', 'Miguel de Cervantes', ['focus']),
  Q('Todas las cosas son difíciles antes de ser fáciles.', 'Thomas Fuller', ['focus']),
  Q('Las raíces de la educación son amargas, pero sus frutos son dulces.', 'Aristóteles', ['focus']),
  Q('Bien hecho es mejor que bien dicho.', 'Benjamin Franklin', ['focus']),
  Q('¿Amas la vida? Entonces no malgastes el tiempo, porque es la materia de la que está hecha.', 'Benjamin Franklin', ['focus']),
  Q('El tiempo es lo más valioso que una persona puede gastar.', 'Teofrasto', ['focus']),
  Q('Aprender sin pensar es inútil; pensar sin aprender, peligroso.', 'Confucio', ['focus']),
  Q('Nada grande se ha hecho en el mundo sin pasión.', 'G. W. F. Hegel', ['focus']),
  Q('El genio no es más que una mayor aptitud para la paciencia.', 'Buffon', ['focus']),
  Q('No basta con ser laborioso; también lo son las hormigas. ¿En qué te afanas?', 'Henry David Thoreau', ['focus']),
  Q('Simplifica, simplifica.', 'Henry David Thoreau', ['focus', 'relax']),
  Q('Las grandes obras no se hacen con fuerza, sino con perseverancia.', 'Samuel Johnson', ['focus']),
  Q('Lo que obstaculiza la acción la hace avanzar. Lo que se interpone en el camino se convierte en el camino.', 'Marco Aurelio', ['focus']),
  Q('Primero di qué quieres ser; después haz lo que tengas que hacer.', 'Epicteto', ['focus']),
  Q('Mientras se aplaza, la vida pasa.', 'Séneca', ['focus']),
  Q('Todos los grandes pensamientos se conciben caminando.', 'Friedrich Nietzsche', ['focus', 'relax']),
  Q('La práctica hace al maestro.', 'Refrán popular', ['focus']),
  Q('Elige la tarea más importante y dale los próximos 25 minutos.', 'Ondas', ['focus']),
  Q('Silencia las notificaciones. Lo demás puede esperar.', 'Ondas', ['focus']),
  Q('Termina primero; perfecciona después.', 'Ondas', ['focus']),
  Q('Bebe un poco de agua, estira la espalda y vuelve a empezar.', 'Ondas', ['focus', 'relax']),

  // Relajación y meditación
  Q('Sufrimos más a menudo en la imaginación que en la realidad.', 'Séneca', ['relax']),
  Q('La vida, si sabes aprovecharla, es larga.', 'Séneca', ['relax', 'focus']),
  Q('Muy poco se necesita para vivir feliz.', 'Marco Aurelio', ['relax', 'meditate']),
  Q('Cada uno vive solo el instante presente.', 'Marco Aurelio', ['meditate']),
  Q('No pretendas que las cosas sucedan como quieres; quiere que sucedan como suceden, y te irá bien.', 'Epicteto', ['relax', 'meditate']),
  Q('Nada en el mundo es más blando que el agua, y nada la supera para vencer lo duro.', 'Lao Tse', ['meditate', 'relax']),
  Q('El que sabe no habla; el que habla no sabe.', 'Lao Tse', ['meditate']),
  Q('Todo lo que somos es el resultado de lo que hemos pensado.', 'Dhammapada', ['meditate']),
  Q('Mejor que mil palabras vacías es una sola palabra que traiga paz.', 'Dhammapada', ['meditate', 'relax']),
  Q('Como una roca firme no se mueve con el viento, el sabio no se altera ante la alabanza ni la crítica.', 'Dhammapada', ['meditate']),
  Q('Ten paciencia con todo lo que aún no está resuelto en tu corazón.', 'Rainer Maria Rilke', ['relax', 'meditate']),
  Q('Escribe en tu corazón que cada día es el mejor del año.', 'Ralph Waldo Emerson', ['relax']),
  Q('Sin música, la vida sería un error.', 'Friedrich Nietzsche', ['relax', 'focus']),
  Q('La música expresa lo que no puede decirse y aquello sobre lo que es imposible callar.', 'Victor Hugo', ['relax']),
  Q('Mira por la ventana un minuto y deja que la vista descanse a lo lejos.', 'Ondas', ['relax']),
  Q('Exhala más despacio de lo que inhalas: el cuerpo entiende que puede descansar.', 'Ondas', ['relax', 'meditate', 'sleep']),
  Q('Respira por la nariz, despacio, hacia el vientre.', 'Ondas', ['meditate']),

  // Sueño
  Q('Bien haya el que inventó el sueño, capa que cubre todos los humanos pensamientos.', 'Miguel de Cervantes', ['sleep']),
  Q('Oh sueño, dulce sueño, tierna nodriza de la naturaleza.', 'William Shakespeare', ['sleep']),
  Q('El sueño, que vuelve a tejer la enmarañada madeja de las preocupaciones.', 'William Shakespeare', ['sleep']),
  Q('Toda la vida es sueño, y los sueños, sueños son.', 'Pedro Calderón de la Barca', ['sleep']),
  Q('La noche trae consejo.', 'Refrán popular', ['sleep']),
  Q('Nota el peso de tu cuerpo sobre la cama. No tienes que sostener nada.', 'Ondas', ['sleep']),
  Q('Si llega una preocupación, apúntala para mañana y vuelve a la respiración.', 'Ondas', ['sleep']),
  Q('Relaja la frente, los ojos y la lengua.', 'Ondas', ['sleep', 'meditate']),
];


export const quotesForMode = (mode) => QUOTES.filter((q) => q.modes.includes(mode));
