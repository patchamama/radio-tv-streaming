# radio-german

Static web app to listen/watch information in German (plus en-GB, en-US, es-ES, es-MX). Branch: `feat/radio-german`. Delivery: `ask-on-risk`. Test runner: `npm test` (Vitest).

## Specs
- S1: "una web que me permita elegir de información en alemán solamente con diferentes fuentes como radio (https://www.deutschlandfunk.de/, https://www.dw.com/en/top-stories/s-9097, cosmos, https://www1.wdr.de/radio/wdr5/index.html,... ), televisión, podcasts que me permita elegir que deseo escuchar en cualquier momento de streamings o noticias ya guardadas o videos de los principales canales, emisoras de radio y podcasts en alemán por lo que sería necesario hacer una búsqueda de esto en internet y poner las fuentes"
- S2: "puede funcionar complemetamente con un frontend que guarda en gh directamente en un json como si fuera un backend las fuentes diferentes, así como los favoritos y claro el frontend si se especificar la url de gh y el token, podrá guardar con una clave maestra de encriptamiento las credenciales y acceder a estas encriptadas en el localstorage siempre que se desee."
- S3: "El sitio debe de estar en castellano, inglés y alemán y debe de recojer noticias también de los principales canales de igual forma en inglés británico por un lado, por otro en inglés americano y por otro en castellano de españa y castellano de méxico"
- S4: "si existen podcasts o informaciones definidos por nivel (a1, a2, ... c2) que también se pongan esas categorías, por lo que se deben de crear diferentes fuentes en dependencia del idioma"
- S5: "se invistiguen fuentes de audiolibros como los audiolibros en inglés creo que están por categorías en la cambridge library creo y así si existe que se ponga en los diferentes idiomas si esa fuente existe."
- S6: "debe de poder instalarse en el frontend un llm que sirva tipo whisper, sin ser muy pesado (a elegir entre varios) y si se usa un mac, iphone, ... que se pueda usar la gpu para si se desea que mientras se escucha el audio elegido que se vaya poniendo una transcripcion simultánea si se elige y desea."
- S7: "opción de guardar podcasts o audios que le gusten a uno para favoritos para volver a escucharlos y también que se puedan marcar posiciones en estos con notas si se desea."
- S8: "streamings en vivo de diferentes categaorias como noticias, documental, ... y me gustaría que exista un buscador potente también para poder hacer búsquedas en la mediatek de canales de diferentes idiomas y paises sobre diferentes temas y poder recibir información y de ser posible que se muestren siempre fechas, cantidad de reproducciones, e información importante."
- S10: "agregar fuente de radio reloj y radio progreso si encuentras en es-CU (cuba). Los canales o audios de inglés americano y británico están en el cambridge english reader" (T1, T7)
- S11: "agrega los canales de podcasts easy-german y otros para aprender idiomas que encuentres y si es posible hacer posible busquedas e integrar reproduccion de plataformas como spotify con acceso a su api si se brinda usuario y contraseña, ivoox y otras de podcasts que tengan integración o api gratuida y que permitan hacer búsquedas, integra estas funcionaliddes." (T9, T5)
- S12: "vete haciendo commit + push origin main a un repo en gh de nombre radio-tv-streaming actualizando un README moderno sin emojies ni poniendo como colaborador a claude ni en los commits y además que tenga los tags de las tecnologías usadas. En settings se puede poner el token y agregar elementos en cada canal por idioma y sección/categoría más elegir el llm para las transcripciones."
- S13: "también si se brinda usuario y contraseña con varias cuentas en audible y este permita integración con api o alguna forma y su integración en la app, pues también que se haga, así como, que si se agregan varios datos de acceso a diferentes plataformas con usuario y contraseña, al hacerse búsqueda debe de hacerse la búsqueda con las diferentes credenciales y también se puede hacer un caché o base de datos en el browser con esos contenidos." (T5)
- S14: "en el caso de la transcripción, me gustaría que se intente hacer la transcripción simultánea usando el audio que se genere en vivo directamente." (T6)
- S15: "si se puede descargar localmente en el frontend el audio y hacer rápidamente la transcripción y mostrarla cuando esté lista más mostrar barra de progreso mientras se hace y no parar la reproducción del audio mientras se hace el proceso, pero también brindar opción de transcripción simultánea." (T6)
- S16: "vete haciendo deploy tras cada push y crear un start.bat y start.sh ... build.bat y .sh"; "el build debe de instalar los requerimientos necesarios en el so, y la página debe de estar pensada para que se vea bien en dispositivos móbiles y además que funcione offline"; "vete poniendo en el readme las fases cubiertas y lo pendiente más un todo" (T10)
- S17: "si existe un pequeño resumen y nombre de noticias, también mostralo en cards y poner icono de play en cada card que se desee playear, en caso o modo desktop que se use el espacio en pantalla disponible de forma inteligente." (T11)
- S18: "poner en settings qr code para escanear página y abrirla directamente desde cualquier móvil." (T11)
- S19: "deseo que la página se vea moderna y bonita con diferentes configuraciones de colores y además en el localstorage debe de guardarse el útimo medio playeado si se interrumpe en algún momento y se vuelve a abrir." (T12)
- S20: "poner modo texto y modo iconos los menues, categorías y apartados, para que se puedan ver cualquiera de los modos, definido en settings. En buscar, que sea una lupa. Idioma con banderas." (T13)
- S21: "ajustes siempre con un icono en la parte superior derecha de settings." (T13); assumption: settings is reached through a gear icon at the top right.
- S22: "las opciones de velocidad, descargar, marcador, ... en un apartado desplegable por defecto oculto." (T14)
- S23: "enves de abrir un icono de play minimalista sin muchos colores  para reproducir pero si la noticia tiene texto, poner icono de texto y que se abra en el navegador la noticia." (T15)
- S24: "las banderas con los idiomas se muestran para seleccionarla si se pulsa en un apartado tipo wikipedia que se seleccione el idioma." (T15)
- S25: "si alguien pone un gh con una dirección del usuario y un token, que se pueda crear en este un repo para guardar las fuentes deseadas y si se desea que se copien las fuentes por defectos definidas aquí." (T16)
- S26: "pon licencia mit y agrega esta funcionalidad:   Lock screen and headset controls (Media Session) , en el teléfono debe de ser un pwa." (T17, T18)
- S27: "En el caso de spotify con premium que se puedan reproducir los podcasts de ahí que uno seleccione." (T19)
- S28: "Me gustaría que se puedan agregar varias fuentes de gh con diferentes urls y tokens." (T20)
- S29: "si los canales diferentes de las fuentes tienen un logo o favicon, que se ponga en los cards y claro, en el json. No veo la opcion de mostrar todo en la categorias" (T21; assumption: "show all" means labelled all filters that stay visible in icon mode plus a view listing every source)
- S30: "aqui aparece dos veces el icono de favoritos" with pasted player text that also shows "Dieses Audio kann nicht direkt gelesen werden. Versuche das Mikrofon." (T17, T22)
- S31: "si se pulsa en el botón de settings se muestran estas pero si se vuelve a pulsar,se ocultan. Por otro lado, pon los iconos o favicon de las radios y otras fuentes. En cada card el icono de favoritos debe de aparecer en la parte superior derecha, los iconos del idioma de la app van dentro de settings. Las categorías y sus filtros van ocultas hasta que se pulse en un icono después de los tipos de fuente, con un icono de filtro que permitiria que se muestren u oculten." (T23; assumption: non-playable items can also be favorites, as links)
- S32: "la app en settings debe de permitir exportar e importar las fuentes y configuración. También en modo escritorio/tablet debe de poderse configurar en settings si el reproductor se muestra a la derecha, izquierda, arriba o abajo." (T24)
- S33: "en el caso de los streamin de radio, podcast, tv, si se sabe el nombre de lo que se está transmitiendo, debe de mostrarse con algún efecto de en vivo, quizás con un texto en movimiento, el titulo de lo que se está transmitiendo, también si se tiene la fecha y hora de la última entrada que aparece en un card que se muestre con letra pequeña la última pero si es del mismo día, solo la hora." (T25)
- S34: "los titulos de las noticias y tv si se llevan mucho espacio, deben de mostrarse en movimiento." (T25)
- S35: "si es en vivo claro que no poner hora ni fecha" (T25)
- S36: "poner icono de random para mostrar canal radomize cambiando randomize del idioma seleccionado y si hay un filtro o tipo de canal, de este filtro. Los idiomas de la app deben de aparecer en settings, y donde aparece ahora el listbox a elegir un idioma de la app, ahí debe de aparecer los idiomas de las fuentes." (T26)
- S37: "en modo teléfono o mobile por defecto que se muestren solo los iconos de las fuentes sin texto, pero se puede cambiar en los settings" (T26)
- S38: "la parte de las fuentes debe de mostrarse en una sola linea que se puede mover a los lados con icono que muestra que hay más iconos o opciones" (T26)
- S39: "pon todo en el menú movible en una sola linea, también el idioma a seleccionar, el buscador y settings" (T27)
- S40: "y en ese menú no debe de quedar nada afuera como filtros y random, todo dentro" (T27)
- S41: "pero poner un botón que permita desplegar en dos lineas el menu o contraerlo en una sola linea, por defecto en dos lineas" (T28)
- S42: "agrega en settings opción que permita en android y iphone agregar a las apps la aplicacion en el telefono como una aplicación más." (T29)
- S43: "es posible en iphone desde settings solicitar que se vuelva a abrir la app en safari por si uno lo abre en otro browser?" (T29)
- S44: "no veo en setting la opción de importar los datos y fuentes, al importarse se coinciden con otras definidas, no duplicar." (T30)
- S45: "cuando se esté reproduciendo un canal, que aparezca también en el card resaltado con otro color." (T31)
- S46: "si se encuentra una version más moderna en la app, mostrar junto con la version en el frontend "Update!" y si se pulsa ahí, que se actualice la misma" (T32)
- S47: "no me sale opciòn que permite mostrar en 2 lineas todas las opciones" (T28)
- S48: "mientras se escuchan noticias, deseo que las principales noticias se muestren bajo la card de reproduccion en dos líneas por defecto en texto mobil pero en settings se puede elegir si se muestra esta linea de información o no y la velocidad." (T33)
- S49: "crear releases también con cada actualización" (T34)
- S50: "y también paquete para macosx, linux, windows, android y iphone en los releases (en mobiles pwa paquetes que se pueden instalar). Actualizar el readme y pon lindo la parte de reproducir ahora en el deploy con algún gif animado si es posible para escuchar algo live o algo así." (T35)
- S51: "pon color por defecto Traube" (T36)
- S52: "el niveau debe de mostrarse si solamente existe algún elemento definido en ese nivel sino que no se muestre, asi mismo los iconos de canales deben de mostrarse si hay algún elemento en este, si esta vacio que no se muestre." (T37)
- S53: "prueba opción de abrir con safari desde el setting la app" (T29)
- S54: "crea version 2.0 con lo existente" (T35-T37)
- S55: "es posible si el teléfono tiene un device o receptor de radio que se use este e incorporarlo a la app, que funcione con android o iphone y que pueda sintonizar estaciones de radio?" (question, answered: no browser API)
- S56: "y a la última pregunta, en un pwa no es posible acceder al radio?" (question, answered: no; only an external USB receiver through WebUSB)
- S57: "cada vez que se acceda a settings que se chequee la version actual de la app." (T38)
- S58: "es posible entonces acceder desde android con USB RTL-SDR si se conecta en el teléfono, existen estos dispositivos para usb c?" (question, answered: yes through WebUSB; not implemented)
- S59: "me gustaría que en el caso de los canales de televisión que tienen mediatek, como arte, que se ponga un icono que permita ver las opciones que hay en la mediateck de ese canal, mostrando en cards los titulos, con cover y descripción de los docmentales u otros programas disponibles." (T39)
- S60: "Por otro lado, me gustaría que se agregue un nuevo repo privado que contiene otros canales como este de youtube: [playlist] de nombre German-Buch y este otro canal: English-Audiobooks con esta url: [playlist] y ponle de nombre audios-privados siendo un repo privado y en el mismo se muestre en el README información del repo pero también un QR que permita con la ayuda de este agregar la fuente completa en la app, así que la app debe de permitir escanear y agregar por esta vía fuentes de gh y me gustaría que se ponga si es posible también en el qr el token del repo." (T40, T41; playlist addresses are kept only in the private repository)
- S61: "En el caso de las mediotecas debe de ponerse con el nombre, entre paréntesis la cantidad de elementos encontrados." (T42)
- S62: "por defecto la app debe de abrirse en el idioma del so en que se abra." (T43)
- S63: "cómo puedo craer en gh un token fine-grained" / "agrega esta información de como crear el token y el qr en el repo audios-privado" (T41)
- S64: "en el caso de videos de youtube que tienen una descripcion con tiempos en la misma, se debe de mostrar en el card un icono que permita mostrar el indice y moverse en posiciones del indice en youtube al tiempo seleccionado." (T44)
- S65: "si se elije un elemento de un video de youtube, debe de mostrarse la barra de reproducción del mismo con el tiempo y la opción de mostrar los subtitulos en caso de tener subtitulos." (T45)
- S66: "en el caso de mostrarse la mediatek ademas de la opción de mostrar la misma en un tab nuevo, debe de aparecer el play para reproducirlo en la app si eso funciona y es posible." (T46)
- S67: "pon el icono de historial que permita al pulsar en este, ver lo que se ha visto cada día organizado por la hora en que se vio." (T47)
- S68: "permitir que el card que se está reproduciendo se pueda ampliar al tamaño de la pantalla sin maximizar directamente, se ponga de tamaño normal o minimizar." (T48)
- S69: "en modo escritorio, al poner un video, si el mismo se ubica en modo botton el player, se ve mucho más grande que el tamaño exitente en el bottom, por otro lado, en modo escritorio la linea que separa el player y el apartado de cards debe de ser una linea movible. También debe de aparecer aquí un botón que permita cambiar el tamaño del apartado del player a maximizado, minimizado y normal que debe de aparecer en la parte superior derecha" (T49)
- S70: "si se maximiza un video de youtube, no se muestra más los subtitulos, por otro lado, en videos de youtube debe de mostrarse el icono de youtube" (T50)
- S71: "al reproducirse un medio, debe de registrarse cada cierto tiempo, ejemplo, 10 segundos en el historial la última posición y si se pulsa en el historial en ese video, revisa que se empiece a reproducir a partir de la última posición." (T51)
- S72: "agregar botón u oopción de actualizar que permita actualizar fuentes en la app existentes, lo que permita descargar nuevamente las fuentes." (T52)
- S73: "Al actualizarse una fuente que contiene un listado de YouTube, el listado después no se actualiza en la app (playlist). También, en la app cuando se elige la transcripción, al descargar el modelo después al empezar la transcripción se va a otra pantalla y no funciona usando safari" (T53, T54)
- S74: "Si se rompe la conexión en Internet, poner un toast informándolo mientras esté así. Agrega opción de caché con un icono para cuando no haya internet poder escuchar lo que esté en caché, usa para ello un icono en la barra de menú y al estar en offline resaltar este icono por otro lado si se desea poner un audio en caché poner icono en cards en que es posible cachear la info" (T55)
- S75: "Cuando se pulsa en guardar el caché debe de aparecer un spin hasta que se termine de guardar en el caché el elemento" (T56)
- S76: "En el caso de reproducirse medios que se orden guardar en caché, que automáticamente se guarden en caché pero que también se pueda poner fijo en caché elementos que se seleccionen." (T57)
- S77: "En el caso de podcasts al mostrar la ficha con algún elemento o capítulo, que se muestre un icono que permita abrir ese canal con todos los elementos" (T58)
- S78: "Si se mueve en el teléfono la pantalla a la derecha izquierda, que se muestre el próximo menú a la izquierda i derecha" (T59)
- S79: "En setting agregar alarma que permita abrir un canal de radio a la hora que se programe." (T60)
- S80: "Agrega 3sats y zib2 a los canales radio" (T61)
- S81: "Agrega entonces 3sat también a TV Zib2 entonces en podcast" (T62)
- S82: "Mejora que en settings se pueda programar la acción de swip a derecha y izquierda pudiendo elegir también próximo canal de radio o anterior o noticia o podcast, en dependencia de donde se esté, quizás que se pueda definir acción con doble clic o cosas así que se puedan programar" (T63)
- S83: "Agrega radio enciclopedia a canal de Cuba y un canal de jazz clásico y jazz latino  y de música brasileña directa en audios" (T64)
- S84: "Pon por defecto doble toque que muestra próxima entrada de ese canal" (T65)
- S85: "Agrada en canal de música salsa, forro y zug selecciones" (T66)
- S86: "Pon por defecto que doble toque en pantalla es reproducir próximo elemento del canal activo" (T67)
- S87: "Eso último si pantalla está bloqueada mostrar opción de próxima elemento" (T68)
- S88: "El audio o elemento que se esté reproduciendo, si se cambia de menú, debe de permanecer el menú de alguna forma marcado con un subrayado o icono pequeño de play que indique donde se está reproduciendo" (T69)
- S89: "Pon que en las tarjetas o cards se puedan compartir con los elementos del teléfono compartiendo la dirección de tu de la app deployada con una URL de lo compartido de forma que cualquiera pueda abrirlo así que hay que agregar opción de parámetros get a la app en deploy" (T70)
- S90: "Cuando el card del player se minimice, que aparezca siempre el botón de play o stop" (T71)
- S91: "Si alguien abre en el tel una fuente externa que no existe de la app que se ponga un botón de añadir que permita agregarla a las fuentes internas personales de la app" (T72)
- S92: "En modo desktop y tablet junto con el player poner opción que permite cambiar posición del mismo en la web app. En el card que se está seleccionado pues se está reproduciendo, poner play con círculos dando vuelta si está en play y si está parado, normal y que funcione este botón para esas acciones" (T73)
- S93: "También agregar opción de mostrar directamente en el card seleccionado el player y no como un player aparte y poner eso en el settings" (T74)
- S94: "Arregla que si el reproductor muestra top o right, que el visor en vídeo se vea completamente en el área con el height maximizado ocupando todo el espacio posible a la izquierda disponible y pon los textos y controles de este a la derecha, revisa y prueba esta opción para que se vea bien pues ahora aparece muy pequeño el visor en vídeos pero en audios puede quedarse como está" (T75)
- S95: "En top o botom\nCorrección, no right , solo en arriba y abajo al mostrarse el player\nEn el tel al ponerse el player en tamaño normal, los cards últimos no salen visibles en el contenido mostrado y hay que minimizarlo si se desea abrir un card de los últimos" (T76)
- S96: "Al activar una alarma pone si se deja permanecer como opción o no" (T77)
- S97: "Agrega que se pueda abrir en el teléfono una carpeta con música o un archivo y reproducir, agregando un card que permita hacer eso en música y que se pueda seleccionar una de esas canciones en la alarma" (T78)
- S98: "Pon el settings en tiempo que falta para la alarma entre paréntesis" (T77)
- S99: "Si hay alguna alarma activa poner junto al icono de settings en superíndice un icono de alarma" (T77)
- S100: "Y que se puedan poner varias alarmas y activarlas, borrarlas o desactivarlas" (T77)
- S101: "Pon el card de mi música minimizado si no hay música seleccionada y pon esta al final de los cards" (T79)
- S102: "Me gustaría que en la transcripción si es posible que mejor se vaya saliendo palabra a palabra y que se haga autoscroll para ver la línea actual que va saliendo" (T80)
- S103: "además revisa pues se ven varios scroll bar en el player y se ve feo y hay que optimizar eso" (T80)
- S104: "Revisa el canal de TV DW pues no se está reproduciendo" (T81)
- S105: "Si... adicionalmente a los canales en inglés y español asegúrate que de esté" - yes to a button opening the official page when a signal fails, and the German channel must be there too (T81)
- S106: "Es posible en la transcripción moverse atrás a una posición anterior de un streaming en vivo?" - accepted with "Si": television first, then radio recording the last minutes (T82)
- S107: "Arregla que el scroll automáticamente muestre la última línea si se erige una opción de que se active solamente" (T83)
- S108: "En el caso de cards que se muestran con otros cards que tienen imágenes y otras no, los que no tienen instead que pongan una imagen vacía y así que haya uniformidad en los cards" (T84)
- S109: "Si se cambia de idioma de los streamings o canales, que se refresque todo y por defecto los canales que no tienen contenidos que no se muestren en el menú" (T85)
- S110: "en el caso de que se vaya atrás en un streaming con transcripción o se pare el mismo, deseo que en el background se siga reproduciendo y guardando el audio y así que me permita ir generando la transcripción sincronizada para después escuchada y de eso quizás se puede encargar con multitasking el worker del pwa" (T86)
- S111: "que se pueda elegir con un botón que se haga esa tarea en cualquier streaming o elemento que tenga audio con acción de guardar audio con transcripción y que la misma se guarde en el caché [...] en el caso de streamings que se guarde hasta una hora y si ya empezó a guardarse y existe más de 3 mins guardados, que se pueda reproducir en lo que se sigue guardando y transcribiendo [...] si un card ya tiene algun streaming guardado con transcripción, que aparezca un icono de reproducción del mismo, pero también que haya siempre un icono de a partir de ese momento empezar a guardar otra transcripción [...] en la parte de caché se verían grabados con un color específico los cards de los streamings con transcripción guardados" (T86)
- S112: "Asegurate que se use eficientemente el gpu de los iphone y mac para las transcripciones y en androids si existe y está implementado también con los modelos existentes" (T87)
- S113: "la paginación debe de ser automática, así si se detecta que estamos al final de la pantalla y hay más información o cards que mostrar que se cargue solo." (T88)
- S114: "si el modelo se descarga una vez, no hay que volverlo a descargar cada vez que se elije transcribir, pues se está haciendo eso y el modelo debe de quedar persistente." (T89)
- S115: "si se pone el mouse encima de alguna de las noticias que se están mostrando en movimiento, al pararse el movimiento deseo que se muestre la noticia (título) como una nota encima del mouse y en el teléfono que se muestre en una ventanita el título de la noticia y si se pulsa en este, que se abra la noticia." (T90)
- S116: "agrega a la sección de TV, ARD y ZDF con su acceso a la mediathek." (T91)
- S117: "se puede pasar la alarma al worker y así se asegura uno que funcione aunque el teléfono esté bloqueado?" answered no; accepted alternative: "me gusta mucho la idea del modo noche, hazlo." (T92)
- S118: "Cuando esté en modo guardar y transcribir, deseo que aparezca un timer con el tiempo que se está grabando" (T93)
- S119: "En la parte de caché, debe de ir actualizándose el tiempo que lleva grabando" (T93; already met by 2.31.0, checked in Chromium)
- S120: "Y pon en settings que se defina el tiempo máximo de grabación y por defecto una hora, más el modelo a usar para la transcripción" (T94)
- S121: "Deseo que se pueda configurar la app, quizás pasando el truco de la alarma y el audio sin sonido para programar que se guarde la transcripción de un streaming en un tiempo determinado de forma automática"; "La petición anterior es para programar que se guarde un stream en un momento del día determinado con la transcripción" (T95)
- S122: "Es posible que si se detecta un sonido que pare la app en modo noche que se vuelva a retomar la app, quizás con la ayuda del worker"; accepted proposal: "Si, hazlo" (immediate retry, notification through the service worker, ignored pause buttons) (T96)
- S123: "Cuando se está grabado en la app sin interactuar con ella ni sonido que se ponga en modo noche" (T97)
- S124: "mejora que si se cambia el tamaños de la parte en que se muestra el menú y se estrecha, que el menú se convierta a como se ve en los dispositivos moviles, pues estoy cambiando el tamaño de la pantalla a la derecha del player y poniendolo grande y cuando se pone pequeño a la izquierda donde están los menues se pone en formato vertical, aunque los cards si se organizan bien ocupando una sola columna" (T98)
- S125: "en el caso de desearse ver con subtitulos o transcripción algún stream, para que se vea sincronizado, retrassa unos segundos el mismo y para que el transcriptor vaya con tiempo y se genere sincronizado el streaming. Así para que se haga de forma inteligente, puede retrasarse automáticamente aumentando los segundos de retraso hasta detectarse que va fluido." (T99)
- S126: "El modo de noche que se activa cuando se pone una alarma o cuando se manda a guardar un streaming, debe de activarse en alarmas solo cuando está conectado el mobil a la corriente y se detecta que está conectado a la corriente, sino no ponerlo, aunque en settings se puede poner una opción que permita activar en modo noche o no cuando se conecte el tel. a la corriente o no." (T100)
- S127: "en el caso de los favoritos, poner play para reproducirlo pues me sale nada más para abrirlo externamente en el caso de fuentes como ARTE" (T101)
- S128: "revisa que los videos y audios que se pongan en favoritos, que tengan play y si se pulsa el play debe de verse en el player aparte" (T102)
- S129: "también en videos de youtube que se use el player" (T102)
- S130: "si, todo" in answer to "¿Querés que los programas de ARTE y RTVE de la mediateca también vayan al player?" (T103)
- S131: "estoy probando la transcripción y no funciona tan bien la simultaneidad pues he visto que no ha retrasado el streaming para lograrlo, revisa eso y si se está playeando debe de pararse y esperar unos segundos para dar con tiempo al transcriptor el audio del streaming y después reproducirlo con el delay de audio y así que salga la transcripción en tiempo, en este caso también se puede brindar una opción que permita retrasar más el audio en relación a la salida de la transcripción manualmente y quizás con eso retroalimentar aquí como ajustarlo." (T104)
- S132: "si cambio de canal de audio a otra emisora y doy a que se muestre la transcripción, se vuelve a cargar  el modelo y no debería de ser pues ya estaba cargado previamente." (T105)
- S133: "estan saliendo a veces texto con caracteres especiales que se están traduciendo mal la encriptación y por ejemplo con \"ö\" se muestra un simbolo extraño, corrije esto." (T106)
- S134: "agrega también zoom que permita hacer zoom de los subtitulos o transcripción mostrada" (T107)
- S135: "también en modo transcripción que se muestre el delay existente en la pantalla" (T108)
- S136: "al mostrarse la transcripción que se pueda opcionalmente ocultar la parte de los ajustes o mostrar" (T109)
- S137: "en el player pon un botón físico antes del botón de guardar y compartir que permite play/stop el audio" (T110)
- S138: "corrije que cuando se descarga el modelo el cambio de porciento por un lado sube al 80% después muestra 34% [...] que se mantenga el porciento menor [...] con una barra de progreso" (T111)
- S139: "mejora las opciones que se muestran en el player para que se vean más profesionales y modernas visualmente" (T111)
- S140: "las noticias que se muestran en movimiento ponerlas quizás con diferentes colores, o tipo de letra cada una para distinguirlas bien" (T111)
- S141: "pon modo claro/oscuro definible con un icono" (T111)
- S142: "en el caso de canales de tv reproduciéndose no es posible retrasarlo y solo capturar el audio y hacer la transcripción y después con el retraso poner la transcripción, aunque esto determine más uso de datos?" (T112; accepted with "sí")
- S143: "en settings agregar una opción de testear modelo [...] que se selecciones el modelo por defecto y en caso de que la app detecte [...] un modelo muy grande y que hay demasiados retrasos y paradas (3 por ejemplo) que se cambie al modelo inferior" (T114)
- S144: "cambia en setting el botón \"Comprobar de nuevo\" por un icono de refresh." (T114)
- S145: "si se puede detectar si está a la corriente o el nivel de carga, que si está con nivel de carga bajo, se apague o quite el modo noche, si se está cargando se puede activar en caso de tareas que lo requieran como la alarma" (T115)
- S146: "corrije en player que los botones de play, guardar,... estén siempre visibles, las opciones que se pueden ocultar son las demás del idioma del audio, entrada del audio, elegir modelo (agregar esta opción), retraso" (T116)
- S147: "retrasa por defecto 2 segundos más el audio de la trANSCRIPCIÓN" (T116)
- S148: "si se ponen subtitulos revisa porque se pone más largo de lo normal la sección (height)" (T117)
- S149: "corrije textos de transcripciones pues a veces pone 20 comas seguidas y cosas así que no están bien, quizás poner tres puntos y ya." (T117)
- S150: "cuando se está en una espera [...] mostrar un spin pero mejor quizás un gif animado en el centro de la pantalla [...] lustig o gracioso, también poner en settings opción para mostrar o no este gif animado" (T118)
- S151: "Si se está en modo transcripción y se cambia de emisora, me gustaría que se mantenga la transcripción de igual forma." (T118)
- S152: "que se ponga el tiempo de grabación por delante que exite ya cacheado con colores y si es verde todo bien, amarillo que falta poco y rojo que puede desincronizarse o haber paradas [...] si está frecuentemente en rojo porque va lento la transcripción y no por razones de velocidad lenta del streaming, valorar usar un modelo de transcripción inferior y más rápido." (T118)
- S153: "que el modelo de transcripción devuelva palabra a palabra con relacion al audio y el tiempo [...] con resaltado la sincronización de la voz con la palabra? si eso es posible, mejor que se implemente" (T119)
- S154: "poner test automático que evalue con ese hardware los diferentes modelos y evalue con cual va mejor [...] en relación a calidad, velocidad, ... y para este test que ponga una barra de progreso." (T120)
- S155: "opción de de traducción a un idioma de la transcripción y de seleccionarse esto que se muestre la traducción con letra más pequeña y en italica bajo cada transcripción y quizás para esto se necesite más tiempo de delay [...] y además que se use un modelo más ligero." (T121)
- S156: "la opción de retraso extra del sonido se pudiera no tener en cuenta siendo automático" (T119)
- S157: "en la transcripción con resaltado de palabra, de alguna forma hay que guardar esto en la transcripción para al verse el audio que se muestre correctamente el resaltado." (T119)
- S158: "en los audios con transcripción guardados que aparecen en caché, agregar opción de descargar audio con transcripción y transcripción iría acompañada de formato .srt y formato de resaltado para vlc" (T122)
- S159: "me gustaría que se pueda descargar también un .mp4 poniendo de portada el favicon o imagen del canal con más calidad." (T122)
- S160: "actualiza readme con últimas funcionalidades e ideas, resaltando transcripciones, ideas de transcripciones, modelos usados, algoritmos usados, ideas para mantener la alarma." (T123)
- S161: "revisa que la transcripción funcione en otros idiomas como inglés, español y portugués." (T124)
- S162: "Agrega también unos canales de noticias y radio en portugués de portugal y de brasil y algunos podcast sobre cultura y música de brasil, así como de artes marciales. También agrega podcasts en inglés, alemán y castellano sobre artes marciales e historia de la música" (T124)
- S163: "en el ipad, pasado un poco de tiempo la pantalla se apaga y se para la app, puedes corregir esto" (T120)
- S164: "cuando se haga una actualización de la app, deseo que en el idioma de la app se muestren las mejoras insertadas desde la versión anterior existente en la app actual hasta la nueva instalada, y para ello deben de existir documentados los cambios hecho en cada version liberada" (T125)
- S165: "poner en settings opción de mostrar historial de mejoras" (T125)
- S166: "en update mejor mostrar la última versión disponible con un icono que muestre actualizar" (T125)
- S167: "junto a los botones siempre visibles de play, grabar,... poner botón de transcribir" (T125)
- S168: "si se selecciona en la transcripción un tiempo determinado para saltar a esa posición, deseo que se desactive la opción "Seguir la última línea" para poder seguir en ese orden."
- S169 (T127): "REvisa los caracteres de noticias como se muestran, por ejemplo ahora en este momento se está mostrando en el canal "WDR 5" una noticia con un caracter raro que no se muestra bien"
- S170 (T128): "has que el settings se pueda maximizar y ver a pantalla completa en modo escritorio o tablet y además pon al inicio de settings siempre unos enlaces que permita de forma rápida desplazarse a diferentes secciones de settings"
- S171 (T129): "opción de eliminar canales provisionalmente [...] ocultar algún canal que no le interese, así que en settings debe de aparecer una opción de ver canales ocultos permitiendo restaurar algún canal"
- S172 (T130): "opción vocabulario que ponga un botón de agregar a vocabulario y de esa forma si se selecciona con clic o seleccion de palabra de la transcripción, que se agregue esa palabra a la lista de vocabulario y automáticamente se realice una traducción de la palabra al idioma que se configure a usar en el vocabulario bidireccionar, ejemplo alemán <> español"
- S173 (T130): "revisar en la misma app las palabras guardadas con tarjetas que las muestren en un idioma u otro, con modo también de aprendizaje que permita al mostrar la palabra solamente en un idioma u otro y seleccionarla después mostrar toda la información de ficha de la palabra", "sección de vocabulario en la app si ya existe alguna palabra", "se guarde todo esto para que se pueda descargar en cualquier momento", "poner la fuente"
- S174 (T131): "si se define un llm a usar (en settings) externo como openai, claude, externo compatible con openai como ollama u otro, que se use con un prompt editable [...] en el contexto de la transcripción [...] 3 traducciones más frecuentes de la palabra, 5 ejemplos, traducción al inglés"
- S175 (T132): "si es posible guardar el pedacito de audio en mp3 en que se dijo la palabra para ver el contexto y que se pueda mostrar con el resaltado de la transcripción ese pedacito por si se desea repetir, así que en la ficha de la palabra debe de apareceer también esta opción"
- S176 (T133): "opción de guardar este en repo externo de gh ya definido, que puede ser uno de fuentes de emisoras"
- S177 (T134): "corrije estos posibles problemas de caracteres para que no funcione con nuevos canales y que se haga la conversion de forma estandar" (read as: so that new channels do not have the problem either; one standard conversion)
- S178 (T135): "En transcripciones guardadas deseo que se brinde una opción de ver estadísticas de palabras más usadas, y así que se muestren las palabras quitando artículos, preposiciones, y estas palabras que no brindan información en sí en diferentes idiomas (inglés, alemán, español, portugués) y mostrar grafica modificable de slice o barra pudiendo seleccionar el top 10, 20, ... y pudiendo seleccionar cualquiera palabra y que muestre los trosos de audio en que aparece con la transcripción con resaltado para ver los ejemplos y aquí también que se brinde la opción de agregar al vocabulario, esta opción de estadísticas debe de mostrarse con un icono de estadísticas y en vocabulario debe de haber un enlace que permita acceder a las transcripciones en el caché y para poder ver las estadísticas y en ese caso que se muestre con resaltado cambiando el color del botón de estadísticas en cada card de caché mostrado, claro que contengan transcripciones."
- S179 (T136): "me gustaría que hagas una demo al final y que la guardes con un gif animado y audio en que se pueda subir a gh y mostrar en modo tel. primero y después en modo desktop como funciona la app, con las transcripciones, vocabulario y otras tareas y mostrando antes de cualquier apartado que se mostrará un letrero de la funcionalidad y después que se muestre la sección y que se suba y sustituya por la actual animación existente."
- S180 (T137): "en el ipad se está parando a veces la transmisión y después se queda parado y hay que volver a darle play al reproductor, hay forma de corregir esto, y para ello quizas registrar si en el player se para en algún momento la reproducción físicamente que esté el estado de parado pero si no se ha hecho y se detecta que está parado, que automáticamente se vuelva al play."
- S9: app version shown in the frontend banner and matching git tag `vX.Y.Z`; no `.claude/` in commits; no AI co-author.

## Tasks
| ID | Task | Specs | Route | Status / evidence |
|----|------|-------|-------|-------------------|
| T9 | v0.4.0 learning podcasts, fyyd, gpodder; Spotify and Podcast Index land with settings (T5); iVoox link only | S11 | inline | done 36f7d45 (v0.4.0) + Spotify/Podcast Index in v0.6.0 |
| T10 | v0.7.0 offline, mobile, scripts, deploy, README roadmap | S16 | inline | done 743926a |
| T11 | v0.10.0 cards, desktop layout, QR | S17,S18 | inline | done (tag v0.10.0) |
| T12 | v0.11.0 themes, resume last media | S19 | inline | done (tag v0.11.0) |
| T13 | v0.12.0 icon/text menus, flags, magnifier, gear | S20,S21 | inline | done (tag v0.12.0) |
| T14 | v0.13.0 foldable player options | S22 | inline | done (tag v0.13.0) |
| T16 | v1.1.0 create data repository, copy default sources | S25 | inline | done (tag v1.1.0) |
| T17 | v1.1.1 fix duplicated player controls shipped in v0.13.0-v1.1.0 | S22 | inline | done (tag v1.1.1) |
| T18 | v1.2.0 MIT license, Media Session, installable PWA | S26 | inline | done (tag v1.2.0) |
| T19 | v1.2.0 Spotify Premium playback (simulated SDK only, no real account) | S27 | inline | done (tag v1.4.0) |
| T20 | v1.2.0 several GitHub repositories | S28 | inline | done (tag v1.4.0) |
| T21 | v1.2.0 channel logos, show-all view | S29 | inline | done (tag v1.2.0) |
| T22 | v1.2.0 transcription falls back between direct and player audio | S30 | inline | done (tag v1.2.0) |
| T23 | v1.3.0 settings toggle, favorite corner, language in settings, folded filters | S31 | inline | done (tag v1.3.0) |
| T24 | v1.4.0 backup of sources and settings, player position | S32 | inline | done (tag v1.4.0) |
| T25 | v1.5.0 on air titles, moving titles, last entry time | S33-S35 | inline | done (tag v1.5.0) |
| T26 | v1.6.0 random channel, source language in header, icons on phones, one-line rows | S36-S38 | inline | done (tag v1.6.0) |
| T27 | v1.7.0 single sliding menu line | S39 | inline | done (tag v1.7.0) |
| T28 | v1.8.0 unfold or fold the menu | S41 | inline | done (tag v1.8.0) |
| T29 | v1.8.0 add-to-phone button with per-device steps, reopen in Safari | S42-S43 | inline | done (tag v1.8.0) |
| T30 | v1.8.0 visible import without duplicates | S44 | inline | done (tag v1.8.0) |
| T31 | v1.8.0 playing card highlight | S45 | inline | done (tag v1.8.0) |
| T32 | v1.9.0 update button | S46 | inline | done (tag v1.9.0) |
| T33 | v1.10.0 moving headlines under the player | S48 | inline | done (tag v1.10.0) |
| T34 | v1.10.0 release per version tag | S49 | inline | done (tag v1.10.0) |
| T35 | v2.0.0 packages per system, README with animation | S50, S54 | inline | done (tag v2.0.0) |
| T36 | v2.0.0 grape colors by default | S51 | inline | done (tag v2.0.0) |
| T37 | v2.0.0 hide empty levels, categories and channel icons; readable settings headings | S52 | inline | done (tag v2.0.0) |
| T38 | v2.0.0 version check on opening settings | S57 | inline | done (tag v2.0.0) |
| T39 | v2.1.0 media libraries of television channels | S59 | inline | done (tag v2.1.0) |
| T40 | v2.2.0 add and share source repositories by QR code; video lists | S60 | inline | done (tag v2.2.0) |
| T41 | private repository audios-privados with README and QR | S60 | inline | done |
| T42 | v2.2.0 entry counts in media libraries | S61 | inline | done (tag v2.2.0) |
| T43 | v2.2.0 interface follows the system language | S62 | inline | done (tag v2.2.0) |
| T44 | v2.3.0 video index with jumps | S64 | inline | done (tag v2.3.0) |
| T45 | v2.3.0 YouTube playback bar with time and subtitles | S65 | inline | done (tag v2.3.0) |
| T46 | v2.4.0 play media library programmes in the app | S66 | inline | done (tag v2.4.0) |
| T47 | v2.4.0 history by day and hour | S67 | inline | done (tag v2.4.0) |
| T44b | v2.3.0 chapter titles without the entry length | S64 | inline | done (tag v2.3.0) |
| T48 | v2.4.0 playing video large, normal or minimized | S68 | inline | done (tag v2.4.0) |
| T49 | v2.4.0 video height in a bottom player, movable line, player size buttons | S69 | inline | done (tag v2.4.0) |
| T50 | v2.4.1 subtitles in large video; YouTube sign | S70 | inline | done (tag v2.5.0) |
| T51 | v2.5.0 saved position in the history and continue from it | S71 | inline | done (tag v2.5.0) |
| T52 | v2.6.0 update sources button in settings | S72 | inline | done (tag v2.6.0) |
| T53 | v2.6.1 lists refreshed in the repository; stale lists of deleted accounts removed | S73 | inline | done (tag v2.6.1) |
| T54 | v2.6.1 transcription in Safari | S73 | inline | done (tag v2.6.1) |
| T55 | v2.7.0 offline toast, offline page and menu icon, save icon on cards | S74 | inline | done (tag v2.7.0) |
| T56 | v2.7.1 spinner while saving, kept across pages | S75 | inline | done (tag v2.7.1) |
| T57 | v2.8.0 automatic copies of what is played, pinned copies | S76 | inline | done (tag v2.8.0) |
| T58 | v2.8.0 channel view from podcast cards | S77 | inline | done (tag v2.8.0) |
| T59 | v2.9.0 swipe between menu sections | S78 | inline | done (tag v2.9.0) |
| T60 | v2.10.0 daily radio alarm | S79 | inline | done (tag v2.10.0) |
| T61 | v2.10.0 3sat and ZIB 2 sources | S80 | inline | done (tag v2.10.0) |
| T62 | v2.10.1 3sat also in TV; ZIB 2 stays in podcasts | S81 | inline | done (tag v2.10.1) |
| T63 | v2.11.0 programmable gestures | S82 | inline | done (tag v2.11.0) |
| T64 | v2.12.0 Radio Enciclopedia and three music stations | S83 | inline | done (tag v2.12.0) |
| T65 | v2.13.0 double tap shows the next entry of the channel, by default | S84 | inline | done (tag v2.13.0) |
| T66 | v2.13.0 salsa, forró and zouk stations | S85 | inline | done (tag v2.13.0) |
| T67 | v2.14.0 double tap plays the next entry of the active channel, by default | S86 | inline | done (tag v2.14.0) |
| T68 | v2.15.0 next element on the locked screen | S87 | inline | done (tag v2.15.0) |
| T69 | v2.16.0 menu entry marked where something plays | S88 | inline | done (tag v2.16.0) |
| T70 | v2.17.0 share cards with a public link and query parameters | S89 | inline | done (tag v2.17.0) |
| T71 | v2.18.0 play or pause when minimized | S90 | inline | done (tag v2.18.0) |
| T72 | v2.19.0 add the source of a shared link to the personal ones | S91 | inline | done (tag v2.19.0) |
| T73 | v2.20.0 player position on the player; playing card button plays and pauses | S92 | inline | done (tag v2.20.0) |
| T74 | v2.21.0 optional player inside the playing card | S93 | inline | done (tag v2.21.0) |
| T75 | v2.22.0 large video viewer in the player panel | S94 | inline | done (tag v2.22.0) |
| T76 | v2.23.0 side player as before; page leaves the real height of the player | S94, S95 | inline | done (tag v2.23.0) |
| T77 | v2.24.0 several alarms, keep or ring once, time left, mark on settings | S96, S98-S100 | inline | done (tag v2.24.0) |
| T78 | v2.24.0 music of the device and as alarm sound | S97 | inline | done (tag v2.24.0) |
| T79 | v2.24.1 my music folded while empty, at the end | S101 | inline | done (tag v2.24.1) |
| T80 | v2.25.0 transcript word by word with autoscroll; one scroll bar in the player | S102, S103 | inline | done (tag v2.25.0) |
| T81 | v2.26.0 official page on failure; German DW without live signal, with its videos | S104, S105 | inline | done (tag v2.26.0) |
| T82 | v2.27.0 going back in live transcripts: TV window, radio replay | S106 | inline | done (tag v2.27.0) |
| T83 | v2.28.0 follow the last line, optional, list fits the player | S107 | inline | done (tag v2.28.0) |
| T84 | v2.28.0 empty pictures beside real ones | S108 | inline | done (tag v2.28.0) |
| T85 | v2.28.0 fresh start on language change, empty sections hidden by default | S109 | inline | done (tag v2.28.0) |
| T86 | v2.29.0 saving with transcript | S110, S111 | inline | done (tag v2.29.0) |
| T87 | v2.29.0 graphics processor on phones with fallback | S112 | inline | done (tag v2.29.0) |
| T88 | v2.29.0 automatic paging | S113 | inline | done (tag v2.29.0) |
| T89 | v2.29.0 model kept and ready | S114 | inline | done (tag v2.29.0) |
| T90 | v2.29.0 headline note and window | S115 | inline | done (tag v2.29.0) |
| T91 | v2.29.0 Das Erste and ZDF | S116 | inline | done (tag v2.29.0) |
| T92 | v2.30.0 night mode | S117 | inline | done (tag v2.30.0) |
| T93 | v2.31.0 recording timer | S118 | inline | done (tag v2.31.0) |
| T94 | v2.32.0 recording length and model in settings | S120 | inline | done (tag v2.32.0) |
| T95 | v2.33.0 scheduled recordings | S121 | inline | done (tag v2.33.0) |
| T96 | v2.34.0 night mode interruptions | S122 | inline | done (tag v2.34.0) |
| T97 | v2.35.0 automatic night mode while recording | S123 | inline | done (tag v2.35.0) |
| T98 | v2.36.0 menu follows its room | S124 | inline | done (tag v2.36.0) |
| T101 | v2.37.0 play for saved pages | S127 | inline | done (tag v2.37.0) |
| T100 | v2.37.0 night mode for alarms when plugged in | S126 | inline | done (tag v2.37.0) |
| T99 | v2.37.0 delayed sound for transcripts | S125 | inline | done (tag v2.37.0) |
| T102 | v2.38.0 favourites and YouTube videos play in the player | S128, S129 | inline | done (tag v2.38.0) |
| T103 | v2.39.0 no player inside cards anymore | S130 | inline | done (tag v2.39.0) |
| T110 | v2.40.0 play and stop button in the player tools | S137 | inline | done (tag v2.40.0) |
| T109 | v2.40.0 foldable transcript settings | S136 | inline | done (tag v2.40.0) |
| T108 | v2.40.0 delay shown on screen | S135 | inline | done (tag v2.40.0) |
| T107 | v2.40.0 zoom of transcripts and subtitles | S134 | inline | done (tag v2.40.0) |
| T106 | v2.40.0 letters of feeds and saved transcripts | S133 | inline | done (tag v2.40.0) |
| T105 | v2.40.0 one shared model | S132 | inline | done (tag v2.40.0) |
| T104 | v2.40.0 sound waits for its text, manual extra delay | S131 | inline | done (tag v2.40.0) |
| T111 | v2.41.0 download bar, player restyle, headline looks, theme button | S138-S141 | inline | done (tag v2.41.0) |
| T112 | v2.42.0 live television held for its transcript | S142 | inline | done (tag v2.42.0) |
| T113 | v2.42.1 flaky CI: tests left a background save running | none (CI failure of scheduled run 47509413075) | inline | done (tag v2.42.1) |
| T114 | v2.43.0 model test, smaller model when too slow, refresh icon | S143-S144 | inline | done (tag v2.43.0) |
| T115 | v2.43.0 battery and night mode | S145 | inline | done (tag v2.43.0) |
| T116 | v2.43.0 player buttons, model choice, 2 s default delay | S146-S147 | inline | done (tag v2.43.0) |
| T117 | v2.44.0 player height with text, subtitle row, repeated text | S148-S149 | inline | done (tag v2.44.0) |
| T118 | v2.45.0 waiting drawing, transcription kept across stations, coloured reserve | S150-S152 | inline | done (tag v2.45.0) |
| T119 | v2.46.0 word timestamps and highlighted word | S153, S156-S157 | inline | done (tag v2.46.0) |
| T120 | v2.47.0 automatic model test with progress | S154, S163 | inline | done (tag v2.47.0) |
| T121 | v2.48.0 translation under each line | S155 | inline | done (tag v2.50.0) |
| T122 | v2.49.0 download saved audio with .srt, VLC highlight and .mp4 with cover | S158-S159 | inline | done (tag v2.51.0) |
| T123 | README: features, transcription ideas, models, algorithms, alarm ideas (after v2.49.0) | S160 | inline | done (tag v2.51.1) |
| T124 | Portuguese editions, new news, radio and podcast sources, transcription in en, es, pt | S161-S162 | inline | done (tag v2.49.0) |
| T125 | v2.48.0 what is new after an update, with a change list per version | S164-S167 | inline | done (tag v2.48.0) |
| T126 | follow off when a time of the transcript is chosen | S168 | inline | done (tag v2.50.1) |
| T127 | strange characters in headlines (WDR 5) | S169 | inline | done (tag v2.51.2) |
| T128 | settings full screen and quick links | S170 | inline | done (tag v2.52.0) |
| T129 | hide channels and restore them from settings | S171 | inline | done (tag v2.53.0) |
| T130 | vocabulary from the transcript: add words, translate, cards, learning, download | S172-S173 | inline | done (tag v2.54.0) |
| T131 | external language model for word cards, editable prompt | S174 | inline | done (tag v2.56.0) |
| T132 | audio piece of each word with highlight | S175 | inline | done (tag v2.57.0) |
| T133 | vocabulary kept in a GitHub repository | S176 | inline | done (tag v2.59.0); GitHub checked against a stand-in only |
| T134 | one standard text conversion for every source | S177 | inline | done (tag v2.51.3) |
| T135 | word statistics of saved transcripts with chart, audio examples and add to vocabulary | S178 | inline | done (tag v2.55.0) |
| T136 | demo with animated GIF and audio, phone then desktop, a title card before each part, replacing the current animation | S179 | inline | pending (after T133) |
| T137 | resume playback that stops by itself, respecting deliberate pauses | S180 | inline | done (tag v2.58.0); not tried on an iPad |
| T1 | v0.1.0 skeleton, i18n, banner, catalog, live radio, player | S1,S3,S9 | inline | done 31e3826 (RED/GREEN, v0.1.0) |
| T2 | v0.2.0 aggregator, news, podcasts, filters | S1,S3,S4 | inline | done (tag v0.2.0) |
| T3 | v0.3.0 live TV, YouTube views, unified search | S1,S8 | inline | done 469d73f (tag v0.3.0) |
| T4 | v0.4.0 favorites, bookmarks with notes | S7 | inline | done 9db1c7a (v0.5.0) |
| T5 | v0.6.0 settings, multi-account vault, GitHub sync, Spotify, Podcast Index, IndexedDB cache | S2,S11,S12,S13 | inline | done (tag v0.6.0) |
| T6 | v0.6.0 local transcription | S6,S14,S15 | inline | done (tags v0.8.0, v0.9.0); verified in Chromium with WebGPU |
| T7 | v0.7.0 audiobooks | S5,S10 | inline | done (tag v0.9.0) |
| T8 | v1.0.0 accessibility, security policy, input validation | S1,S9 | inline | done (tag v1.0.0) |
| T15 | v1.0.0 article button, minimal play, language menu | S23,S24 | inline | done (tag v1.0.0) |

## Log
- L1 (2026-12-03): "me gustaría que me generes una web que me permita elegir de información en alemán solamente con diferentes fuentes como radio (https://www.deutschlandfunk.de/, https://www.dw.com/en/top-stories/s-9097, cosmos, https://www1.wdr.de/radio/wdr5/index.html,... ), televisión, podcasts que me permita elegir que deseo escuchar en cualquier momento de streamings o noticias ya guardadas o videos de los principales canales, emisoras de radio y podcasts en alemán por lo que sería necesario hacer una búsqueda de esto en internet y poner las fuentes, así la web que puede funcionar complemetamente con un frontend que guarda en gh directamente en un json como si fuera un backend las fuentes diferentes, así como los favoritos y claro el frontend si se especificar la url de gh y el token, podrá guardar con una clave maestra de encriptamiento las credenciales y acceder a estas encriptadas en el localstorage siempre que se desee. El sitio debe de estar en castellano, inglés y alemán y debe de recojer noticias también de los principales canales de igual forma en inglés británico por un lado, por otro en inglés americano y por otro en castellano de españa y castellano de méxico, si existen podcasts o informaciones definidos por nivel (a1, a2, ... c2) que también se pongan esas categorías, por lo que se deben de crear diferentes fuentes en dependencia del idioma y además que se invistiguen fuentes de audiolibros como los audiolibros en inglés creo que están por categorías en la cambridge library creo y así si existe que se ponga en los diferentes idiomas si esa fuente existe. También debe de poder instalarse en el frontend un llm que sirva tipo whisper, sin ser muy pesado (a elegir entre varios) y si se usa un mac, iphone, ... que se pueda usar la gpu para si se desea que mientras se escucha el audio elegido que se vaya poniendo una transcripcion simultánea si se elige y desea. También opción de guardar podcasts o audios que le gusten a uno para favoritos para volver a escucharlos y también que se puedan marcar posiciones en estos con notas si se desea. La idea es de forma simple poder escuchar información y noticias en cualquier momento, también pueden ser streamings en vivo de diferentes categaorias como noticias, documental, ... y me gustaría que exista un buscador potente también para poder hacer búsquedas en la mediatek de canales de diferentes idiomas y paises sobre diferentes temas y poder recibir información y de ser posible que se muestren siempre fechas, cantidad de reproducciones, e información importante."
- L2 (2026-12-03): plan approved (static site + GitHub Actions aggregator; versions 0.1.0–1.0.0).
- L3 (2026-12-03): "agregar fuente de radio reloj y radio progreso si encuentras en es-CU (cuba). Los canales o audios de inglés americano y británico están en el cambridge english reader"
- L4: all catalog URLs validated with curl; Cambridge audio is copyrighted: link only, no redistribution.
- L5: "el repo cambialo a publico"; "no preguntes y no pares hasta el final."
- L6: S11 request logged. Spotify has no username/password API: OAuth PKCE with a Client ID instead. iVoox has no public API found: link out and RSS. Version numbers after 0.3.0 shift by one.
- L7: S13 logged. Audible has no public/CORS API and password login is not possible or safe from a web page: link to its search only. Credentials are API keys/OAuth, several accounts per platform.
- L8: S14-S16 logged. Browser check 2026-12-04 (v0.8.0+ local build): radio, TV HLS, podcast, player-audio transcription (German text, GPU), search across providers, 390px no overflow, offline reload shows 30 news items.
- L9: S17, S18 logged. Browser check of v0.9.0: complete-file transcription of 136 s audio in 12 s (model load included) while playing; axe found heading order and label mismatch, fixed in v0.10.0.
- L10: S22-S24 logged. Final browser check (Chromium): with the production policy, live transcription, HLS TV, YouTube embed and QR work; axe reports no violations on radio, news, podcast, search, settings, audiobooks, library in light and dark. Not verified: Safari/iOS devices, Windows and Linux scripts, GitHub sync and Spotify/Podcast Index/YouTube with real credentials.
- L11: S25 logged. Repository is created private. Default copies keep their id: the personal entry replaces or hides the default.
- L12 (2026-12-04): S26-S28 logged. Defect found while preparing them: speed, favorite and download controls were rendered twice and outside the folded panel; the previous test only checked the panel content.
- L13: S29-S30 logged. 78 of 80 sources have a verified logo (none found for srf4, cambridge-readers). Duplicate favorite was fixed in 1.1.1.
- L14: S31 logged. Logos were already delivered in 1.2.0; now also shown in player, library and lock screen. Folded filters still name the ones applied.
- L15: S32-S33 logged. v1.4.0 touches credentials (vault export is ciphertext only, opt-in) and Content Security Policy (sdk.scdn.co).
- L16: S34-S36 logged. Radio metadata inside streams needs a request header that most servers do not allow from browsers; supported guides: ARD programme API, WDR radio text, ORF API. 1.5.0 also fixes the narrow content area of the top player position shipped in 1.4.0.
- L17: S37-S38 logged. A stored 'icons and text' preference (the former default) becomes automatic. Chromium at 390px: no horizontal overflow on any page; axe without violations on radio, podcast, settings, all.
- L18: S39 logged. The app title keeps its own line on phones.
- L19: S40-S41 logged. The fold button sits beside the title so it is reachable in both states.
- L20: S42 logged. iPhone and iPad have no programmatic installation: the button shows the Safari steps. Not tested on real devices.
- L21: S43 logged. x-safari-https is undocumented (community reports only); copy address is the fallback. WebKit states third-party browsers can offer Add to Home Screen since iOS 16.4.
- L22: S44-S45 logged. Two sources are the same when kind and address match (scheme, case and trailing slash ignored); an own source also hides a default with the same address.
- L23: S46-S47 logged. S47: 1.8.0 was not yet published when asked. S46: builds emit version.json, checked on load, on return to the tab and every 15 minutes; copies older than 1.9.0 have no button.
- L24: S48-S49 logged. Assumptions: "texto mobil" read as moving text; headlines show while anything plays, in the language of the playing source. Releases are created by CI from 1.10.0 on; earlier tags have none.
- L25: S50-S55 logged. Packages: Electron for desktop, Trusted Web Activity for Android (debug signed), unsigned web clip profile for iOS (no signed IPA without an Apple developer account). The x-safari-https address opened Safari on Settings in an iOS 18.2 simulator. Colors: the former default is migrated to grape.
- L26: S56-S57 logged.
- L27: S58-S59 logged. Browser-readable libraries: ARD page-gateway (phoenix, tagesschau24), ARTE emac pages, RTVE programme lists; DW through its documentary video channels. ARTE and RTVE programmes open on their site (their player address cannot be read from the browser).
- L28: S60-S61 logged. The token is not written into the repository: a committed token stays in its history. The README QR carries the repository only; the app draws a QR with the token on request, on the device.
- L29: S62 logged. Applies to the interface language; the language of the sources keeps its own selector. Systems in other languages get English.
- L30: S63-S64 logged. Private video lists get their index from update.py in their repository.
- L31: S65-S67 logged. The YouTube player is followed and steered with its messages, without loading its scripts. Probe: ARTE (www.arte.tv/embeds) and RTVE (secure-embed.rtve.es) embeds play in a frame.
- L32: S68 logged. Verified in Chromium on 2.3.0: index jumps, bar, time, pause, subtitle selector on a video with 49 subtitle tracks; none offered on videos without subtitles.
- L33: S69 logged. Verified in Chromium: bottom video 199x112, larger as the line is dragged; maximize 1152x648; minimize keeps playing; ARTE and RTVE play in the app; large and floating video over the page; history by day and hour. The build merged translate and transform into a zero move that held a large video inside its card: rules kept apart.
- L34: S70 logged. Not reproduced in Chromium with the app's large size (subtitles stayed in 12 of 12 samples, selector visible at 1366x700, 390x844 and 844x390); YouTube full screen could not be engaged headless. Hardened: the large layout keeps bar and subtitles inside the window, and the chosen subtitles are asked for again after full screen or size changes. Awaiting the user's confirmation on their device.
- L35: S71 logged. The player saves every 5 s and on pause; YouTube videos every 10 s, on pause and on closing. ARTE and RTVE frames do not tell their position. Within 15 s of the end counts as finished.
- L36: S72 logged. Downloads sources.json and the feeds past the browser and worker copies, re-reads connected repositories (asking for the master password when locked) and refreshes open queries. The published feeds themselves are renewed by the scheduled aggregator.
- L37: S73 logged. List: the private repository holds a snapshot made by update.py; it was behind YouTube (German-Buch 7, now 10) and was re-read and pushed. An automatic workflow for it was blocked by the permission classifier and is left for the user to decide. Safari: reproduced in WebKit 26 (desktop and iPhone profile): the default player capture hung after the model loaded because the audio context stays suspended; now the address is read first. The jump to another screen was not reproduced; likely cause (assumption) is Safari reloading the page for graphics memory, so iPhone and iPad use the processor. Not tried on a real iPhone.
- L38: S74 logged (also: "Has commit y push y realesse cuando termines"). Verified in Chromium at 390 px with the network cut: toast shown, icon highlighted, reload works, saved episode plays from the cache. Live streams, HLS, page players and Spotify cannot be kept; servers without CORS fail and the icon says so.
- L39: S75 logged; spinner state lives in the saved store so it survives changing page.
- L40: S76, S77 logged. Assumptions (not asked): "se orden guardar" read as "se puedan guardar"; automatic copies start after 5 s, keep the last 10, skip files over 300 MB and data-saver connections, can be switched off; "todos los elementos" capped at 500 per podcast, published by the aggregator in data/channels.
- L41: S78 logged. Swipe left opens the next section, right the previous one; stops at the ends; ignored on controls, sideways-scrolling rows, the player, screen edges and pages outside the menu. Verified with emulated touch in Chromium.
- L42: S79, S80 logged. The alarm only works with the app open (a web page cannot wake a closed app or a sleeping phone); screen kept on where possible. 3sat is a television channel: added to radio as the audio of its live stream. ZIB 2 has no live stream of its own: added as podcast with the official ORF feed instead of a radio channel (deviation from S80, reported).
- L43: S81 logged; confirms the ZIB 2 deviation of L42.
- L44: S82 logged. Gestures: swipe left, swipe right, double tap or click. Next/previous follows the cards on screen: plays when the card can play, otherwise scrolls to it and outlines it; only the cards already loaded.
- L45: S83 logged. New category 'music', offered in every language edition (assumption: music should not hide under one language). Streams checked with curl: audio content type and CORS. Enciclopedia mount taken from the 2023 Wikipedia snapshot, its icy-name confirms it.
- L46: S84, S85 logged. Assumptions: "muestra" = scroll and outline without playing; "ese canal" = channel of the touched card; no further entry opens the channel page; cards without a channel (radio, TV) show the next card; "zug" read as zouk. Stations checked with curl (audio type and CORS).
- L47: S86 logged; replaces the default of S84. "Canal activo" = channel of what is in the player; next = the following entry of its list (newest first, so the older one). Without a channel (radio, TV, nothing playing) the next card plays.
- L48: S87 logged. Done with the Media Session next/previous actions. When there is a neighbour, the jump handlers are released so phones show next/previous (assumption about iOS behaviour, not tried on a device). Live radio and TV move among stations of the same kind and language.
- L49: S88 logged. Section = kind of the source of the track; otherwise the page where it was chosen. Marked while loaded in the player, also when paused. Videos embedded in a card stop on leaving the page, so they are not marked.
- L50: S89 logged. The query carries the content (?share=1&title&url|yt|embed|page...), so no server or list lookup is needed; values are validated on read (https media, listed embed hosts, no autoplay). Spotify shares its public page.
- L51: S90 logged. Applied to both minimized forms: the player strip and the floating YouTube video. The button pauses (closing still stops). Embedded players of other libraries keep only their own controls.
- L52: S91 logged. Links now describe their source (kind, feed, name, language, category). Feed addresses with a password or key are left out. Video channels are not offered: a browser cannot read them. Nothing is added without pressing the button.
- L53: S92 logged. Position buttons shown from tablet width, in the normal size of the player. The icon stays a play triangle, as asked; its name says Pause while sounding. Videos embedded inside a card keep their own bar.
- L54: S93 logged. Off by default. The player is laid over room kept by the card, never moved in the page, so nothing restarts. Without the card on screen (another page, filtered out) it appears apart as before; maximized and minimized work as before.
- L55: S94 logged. Baseline at 1280x800: top 199x112, right 391x220. Assumption: video left with texts right applies to the flat panels (top and bottom); a side panel is narrow, so there the video goes first at full width and the panel starts wider. Sizes chosen by the person win. Audio unchanged.
- L56: S95 logged. It corrects S94: the large viewer is only for top and bottom; the wider side panel of 2.22.0 is removed. The fixed bottom padding (16rem) was shorter than a phone player with video (479px of 844): the player now publishes its height in --player-room. Verified in Chromium: rewriting that variable (and the in-card slot) removed it for an instant and the browser pulled the page up; both now replace the value.
- L57: S96-S100 logged. Assumption: 'se deja permanecer' = after ringing the alarm stays on for the next days (default) or switches off. A web app cannot keep access to a folder, so songs are copied into browser storage ('rg-music'). The card is on the radio page, with no category or the music one. Verified in Chromium with two generated WAV files: opened, kept after reload, next song by itself, one-off alarm rang and switched off. A song used as alarm repeats until the message is answered.
- L58: S101 logged. 'No music selected' read as no music opened yet; the card can still be unfolded or folded by hand.
- L59: S102-S103 logged. The model times whole lines, so words are paced by their length inside each line. Verified in Chromium with generated German speech and whisper tiny on GPU (375x667, 390x844, side and top at 1280x720): at most one scroller, current line in view. Whole-transcript following covered by tests only.
- L60: dwamdstream106 answers the master list but every quality is 404; DW announced in March 2023 the end of its German linear TV (teltarif.de). No German live address found; dwstream101 speaks English. Assumption: 'asegurate que de este' = the German DW must stay available, so it stays in the German TV list with its YouTube videos (yt-dwde). Verified in Chromium: card, videos list, official page link on a forced failure.
- L61: S106. Chrome's native HLS gives no seekable range for live, so live television uses hls.js outside Apple browsers (falls back to native on fatal error). Radio keeps 16 kHz mono of the last 10 minutes and replays it with the live player muted. Verified in Chromium with DLF (replay, transcription continued, auto return) and DW Español (video jumped back inside a 30 min window and returned). Safari and phones not verified.
- L62: S107-S109 logged. Assumptions: following the last line is a checkbox that starts on; the last line was hidden because the list ran below the player when a picture stood above. Language means the language of the sources (flag menu); the player keeps sounding. A setting can bring empty sections back. Verified in Chromium: DW Espanol on phone, small phone and side player keeps the last line visible and stops when unchecked; podcasts show 17 empty pictures beside 13 real ones; es-CU hides TV, podcasts and videos.
- L63: S110-S112 logged (original request verbatim in the specs). Assumptions: the page does the recording (a service worker is stopped by the browser, so the PWA worker cannot); the speech model runs in its dedicated worker. 'Se pare' covers pausing and closing the player while transcribing. Language comes from the source.
- L64: S113-S116 logged while implementing. Model download checked in Chromium: after a complete download a reload makes no request to the model servers; losses came from stopping mid download and the cache loading looked like a download. Verified: radio, ZDF, 3sat and episode recordings with German text; playback in step; background saving on pause; ARD and ZDF live and libraries; headline note and touch window; paging on news and audiobooks; Android user agent with q4 encoder gives text like the Mac one. Not verified: real iPhone, Android or Safari.
- L65: S117 logged. A faint noise loops in the player element, which the alarm then reuses; the clock is also checked on the sound's own time reports, and an interruption is retried and announced. Verified in Chromium with an alarm 25 s ahead (silence, interruption, resume, change to Deutschlandfunk). Not verified with a locked phone: only the user's device can tell.
- L66: S118 logged. Timer on the card, in the player and in the offline list; a broadcast counts with the clock, a file the sound already saved. Verified in Chromium (0:03, 0:08, 0:12).
- L67: S119 logged. Offline list timer seen advancing (0:01, 0:07, 0:37); the site still served 2.30.0 when asked.
- L68: S120 logged. Settings, Transcription: model (live and saved) and longest broadcast recording, 15 min to 4 h, 60 min by default; each recording keeps the limit it started with. Verified in Chromium (default 60, 120 kept after reload, recording limit 7200 s).
- L69: S121 logged. A scheduled recording is an alarm with a length: it saves instead of sounding, records what is left when the app wakes late, and night mode ends itself once nothing is waiting, being saved or written. Assumptions: once unless asked to repeat; default length that of the settings. Verified in Chromium with the speech model blocked (start at the hour, night mode kept, end after stopping). Not verified with a locked phone.
- L70: S122 logged. Answered partly possible first; the worker cannot play or reopen the app. Verified in Chromium: a pause resumes within 600 ms, a blocked sound raises the notification, which goes away once it resumes. Not verified: a real call, a locked phone, tapping the notification, headset buttons on a device (unit tests only).
- L71: S123 logged. Assumptions: left alone means 30 s without touch, or the screen locked or app hidden; sound includes an alarm ringing, Spotify and framed players; ending it by hand is respected for that recording; it ends by itself once recording and writing finish. Verified in Chromium (not at 20 s, on at 35 s, off after stopping). Not verified on iPhone, which may refuse sound not started by a touch: the toast then offers Play.
- L72: S124 logged. The header measures itself; below 1024 px it takes the phone layout (name on its line, menu across, icons when labels are automatic). Container queries left aside to keep floating menus placed against the window. Verified in Chromium with the player at the right: 864 px and 384 px narrow, 1284 px full menu.
- L73: S125-S127 logged. Delay: Web Audio delay line over the copied player sound (8-60 s, starts at the last value that was enough), recordings are paused until their file is read ahead; television pictures left out. Charger: Battery Status API only; where missing nothing starts by itself. Favourites: players derived for ARTE and RTVE programmes and shared ones; channels open inside the app. Verified in Chromium: real Whisper tiny on Deutschlandfunk (delay grew 10 to 13 s and held, text in step, player unmuted on stop), ARTE favourite playing. Not verified: Safari and iPhone, a real charger, long sessions.
- L74: S128-S129 logged. Framed players (YouTube, ARTE, RTVE, Spotify) live in the player panel; they are not restored on a later visit. ARD favourites saved from now on keep where their video is asked for; older ones cannot be rebuilt and play after saving them again. ARTE and RTVE programmes inside the media library still open in their card. Verified in Chromium: audiobook favourite sounding, channel video in the player on phone and wide screens.
- L75: S130 logged. Media library programmes, history, shared links and Spotify embeds use the player panel; the in-card frame component is gone. Verified in Chromium with an ARTE programme, which keeps playing after changing page.
- L76: S131-S137 logged. Causes found: where the player cannot be copied (Safari, iPhone, or the reading input) the sound was never delayed; now it is played from the read pieces once their text is there. The model was loaded twice because the station left behind went on being saved with its own engine. The broken letter could not be reproduced: published feeds are clean; fixed the likely paths (exported files without alphabet, feeds in other alphabets, named web letters). Not verified on Safari or phones.
- L77 (2026-12-05): "corrije que cuando se descarga el modelo el cambio de porciento  por un lado sube al 80% después muestra 34% y así variable todo el tiempo, quizás mejor que se mantenga el porciento menor para no dar una idea errónea del avance y me gustaría que se muestre esto con una barra de progreso. También mejora las opciones que se muestran en el player para que se vean más profesionales y modernas visualmente. Pregunta: en un pwa no es posible saber si el teléfono está conectado a la electricidad y la cantidad de batería que le queda al teléfono, quizás con la ayuda del service worker? El service worker en una app no es capaz de lanzar la misma app como cuando recibe un push notification y que se muestra la app o la  notificación, así si hay un checking en el sw de la hora, se puede programar un becker y la app le envía un mensaje que le permite fijar la hora de alarma y canal de audio y al activarse que se envie al frontend visual el play del canal." Follow-ups: "en el caso de canales de tv reproduciéndose no es posible retrasarlo y solo capturar el audio y hacer la transcripción y después con el retraso poner la transcripción, aunque esto determine más uso de datos?" (question, answered, not implemented); "las noticias que se muestran en movimiento ponerlas quizás con diferentes colores, o tipo de letra cada una para distinguirlas bien"; "pon modo claro/oscuro definible con un icono".
- L78 (2026-12-05): "sí", answering "¿Hago ahora la TV con retraso sincronizado, sabiendo el gasto extra de datos?". The sound hls.js already loads ahead of the picture is used, so no second download is needed.
- L79 (2026-12-05): S143-S147 requests, quoted in Specs. Assumptions: low battery is 20 % or less unplugged; slow means 3 of the last 5 pieces take more than 80 % of their length; speed and bookmark stay among the folding options. Found and fixed on the way: holding a live picture for its text was taken as a pause and started a background save (2.42.0).
- L80 (2026-12-05): S148-S149 requests, quoted in Specs. Assumption: "subtitulos" covers both the YouTube subtitle row and the live transcript; both were corrected. Text already saved is not rewritten.
- L81 (2026-12-05): "cuando se está en una espera como cuando se etá sincronizando el retraso o tareas que determinan una espera de segundos, mostrar un spin pero mejor quizás un gif animado en el centro de la pantalla que muestre algo de paciencia o espera y que sea lustig o gracioso, también poner en settings opción para mostrar o no este gif animado pues puede ser demasiado instrusivo. En parte de probar en settings los modelos, poner test automático que evalue con ese hardware los diferentes modelos y evalue con cual va mejor la traducción en relación a calidad, velocidad, ... y para este test que ponga una barra de progreso. Sobre la transcripción, será posible que el modelo de transcripción devuelva palabra a palabra con relacion al audio y el tiempo y así que se vaya mostrando en el texto de la transcripción con resaltado la sincronización de la voz con la palabra? si eso es posible, mejor que se implemente esa solución y así que se pueda seguir más realisticamente y en vivo la transcripción mientras se escucha. Agrega adicionalmente opción de de traducción a un idioma de la transcripción y de seleccionarse esto que se muestre la traducción con letra más pequeña y en italica bajo cada transcripción y quizás para esto se necesite más tiempo de delay para que no hayan pausas en el flujo del sonido y además que se use un modelo más ligero. Mientras se reproducie un audio con transcripción, me gustaría que se ponga el tiempo de grabación por delante que exite ya cacheado con colores y si es verde todo bien, amarillo que falta poco y rojo que puede desincronizarse o haber paradas en un momento, como mostrando el estado de la sincronización y si está frecuentemente en rojo porque va lento la transcripción y no por razones de velocidad lenta del streaming, valorar usar un modelo de transcripción inferior y más rápido. Si se está en modo transcripción y se cambia de emisora, me gustaría que se mantenga la transcripción de igual forma."
- L82 (2026-12-05): checked on Hugging Face: onnx-community/whisper-{tiny,base,small}_timestamped and Xenova/opus-mt for every pair of de, es, en are published. Assumptions: the funny animation is an own drawing (SVG), not a downloaded GIF (licence, size, offline); transcription is kept when changing between live broadcasts and the one left behind is no longer saved in the background.
- L83 (2026-12-05): "con esto último pedido del tiempo de transcripción con resaltado con colores del texto que se va diciendo, la opción de retraso extra del sonido se pudiera no tener en cuenta siendo automático"
- L84 (2026-12-05): "en la transcripción con resaltado de palabra, de alguna forma hay que guardar esto en la transcripción para al verse el audio que se muestre correctamente el resaltado. También en los audios con transcripción guardados que aparecen en caché, agregar opción de descargar audio con transcripción y transcripción iría acompañada de formato .srt y formato de resaltado para vlc, y en ese caso me gustaría que se pueda descargar también un .mp4 poniendo de portada el favicon o imagen del canal con más calidad."
- L85 (2026-12-05): "actualiza readme con últimas funcionalidades e ideas, resaltando transcripciones, ideas de transcripciones, modelos usados, algoritmos usados, ideas para mantener la alarma. también revisa que la transcripción funcione en otros idiomas como inglés, español y portugués. Agrega también unos canales de noticias y radio en portugués de portugal y de brasil y algunos podcast sobre cultura y música de brasil, así como de artes marciales. También agrega podcasts en inglés, alemán y castellano sobre artes marciales e historia de la música"
- L86 (2026-12-05): "en el ipad, pasado un poco de tiempo la pantalla se apaga y se para la app, puedes corregir esto"
- L87 (2026-12-05): "cuando se haga una actualización de la app, deseo que en el idioma de la app se muestren las mejoras insertadas desde la versión anterior existente en la app actual hasta la nueva instalada, y para ello deben de existir documentados los cambios hecho en cada version liberada"
- L88 (2026-12-05): delivery order changed: 2.47.0 model test and screen, 2.48.0 what is new, 2.49.0 Portuguese and sources, then translation, downloads and README.
- L89 (2026-12-05): "poner en settings opción de mostrar historial de mejoras"
- L90 (2026-12-05): "en update mejor mostrar la última versión disponible con un icono que muestre actualizar"
- L91 (2026-12-05): "junto a los botones siempre visibles de play, grabar,... poner botón de transcribir"
- L92 (2026-12-05): "si se selecciona en la transcripción un tiempo determinado para saltar a esa posición, deseo que se desactive la opción "Seguir la última línea" para poder seguir en ese orden." RED: jump.test 2 failed without the change; GREEN with it.
- L93 (2026-12-05): "Agrega nueva funcionalidad en modo transcripción, agregar opción vocabulario que ponga un botón de agregar a vocabulario y de esa forma si se selecciona con clic o seleccion de palabra de la transcripción, que se agregue esa palabra a la lista de vocabulario y automáticamente se realice una traducción de la palabra al idioma que se configure a usar en el vocabulario bidireccionar, ejemplo alemán <> español, así que el modelo existen haga la traducción pero si se define un llm a usar (en settings) externo como openai, claude, externo compatible con openai como ollama u otro, que se use con un prompt editable que permita hacer la traduccion y que en el contexto de la transcripción permita hacer mejor traducción de la palabra y además que ponga 3 traducciones más frecuentes de la palabra, 5 ejemplos, traducción al inglés y que se guarde todo esto para que se pueda descargar en cualquier momento o revisar en la misma app las palabras guardadas con tarjetas que las muestren en un idioma u otro, con modo también de aprendizaje que  permita al mostrar la palabra solamente en un idioma u otro y seleccionarla después mostrar toda la información de ficha de la palabra, para esto agregar sección de vocabulario en la app si ya existe alguna palabra en el vocabulario y opción de guardar este en repo externo de gh ya definido, que puede ser uno de fuentes de emisoras, también al guardar los vocabularios, poner la fuente y si es posible guardar el pedacito de audio en mp3 en que se dijo la palabra para ver el contexto y que se pueda mostrar con el resaltado de la transcripción ese pedacito por si se desea repetir, así que en la ficha de la palabra debe de apareceer también esta opción. Agregar también opción de eliminar canales provisionalmente para alguien que abra la app y que deseo ocultar algún canal que no le interese, así que en settings debe de aparecer una opción de ver canales ocultos permitiendo restaurar algún canal. También has que el settings se pueda maximizar y ver a pantalla completa en modo escritorio o tablet y además pon al inicio de settings siempre unos enlaces que permita de forma rápida desplazarse a diferentes secciones de settings. REvisa los caracteres de noticias como se muestran, por ejemplo ahora en este momento se está mostrando en el canal "WDR 5" una noticia con un caracter raro que no se muestra bien"
- L94 (2026-12-05): "corrije estos posibles problemas de caracteres para que no funcione con nuevos canales y que se haga la conversion de forma estandar"
- L95 (2026-12-05): "En transcripciones guardadas deseo que se brinde una opción de ver estadísticas de palabras más usadas, y así que se muestren las palabras quitando artículos, preposiciones, y estas palabras que no brindan información en sí en diferentes idiomas (inglés, alemán, español, portugués) y mostrar grafica modificable de slice o barra pudiendo seleccionar el top 10, 20, ... y pudiendo seleccionar cualquiera palabra y que muestre los trosos de audio en que aparece con la transcripción con resaltado para ver los ejemplos y aquí también que se brinde la opción de agregar al vocabulario, esta opción de estadísticas debe de mostrarse con un icono de estadísticas y en vocabulario debe de haber un enlace que permita acceder a las transcripciones en el caché y para poder ver las estadísticas y en ese caso que se muestre con resaltado cambiando el color del botón de estadísticas en cada card de caché mostrado, claro que contengan transcripciones."
- L96 (2026-12-05): "es posible en la transcripción usando el modelo de transcripción que este detecte el cambio de voces?" (question only; answered: Whisper does not; possible with pyannote segmentation 3.0 plus WeSpeaker in Transformers.js; not implemented)
- L97 (2026-12-05): T131 done. Found and fixed a defect shipped in 2.54.0-2.55.0: opening the vocabulary with nothing waiting left translation stuck until reload (RED then GREEN). Claude checked with an intercepted request and a local stand-in for compatible servers; no real keys.
- L98 (2026-12-05): "me gustaría que hagas una demo al final y que la guardes con un gif animado y audio en que se pueda subir a gh y mostrar en modo tel. primero y después en modo desktop como funciona la app, con las transcripciones, vocabulario y otras tareas y mostrando antes de cualquier apartado que se mostrará un letrero de la funcionalidad y después que se muestre la sección y que se suba y sustituya por la actual animación existente."
- L99 (2026-12-05): "en el ipad se está parando a veces la transmisión y después se queda parado y hay que volver a darle play al reproductor, hay forma de corregir esto, y para ello quizas registrar si en el player se para en algún momento la reproducción físicamente que esté el estado de parado pero si no se ha hecho y se detecta que está parado, que automáticamente se vuelva al play."
