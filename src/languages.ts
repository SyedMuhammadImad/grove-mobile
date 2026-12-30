export const LANGUAGES = [{id:'en',name:'English'},{id:'es',name:'Español'},{id:'ur',name:'اردو'}] as const;
export type Language = typeof LANGUAGES[number]['id'];
export const validLanguage=(v:unknown):v is Language=>v==='en'||v==='es'||v==='ur';
// Hand-authored interface translations. User records, emails and technical errors are never rewritten.
const rows = `No Apps list? Open the app’s notification settings and look for Override Do Not Disturb.|¿No ves Apps? Abre las notificaciones de la app y busca Omitir No molestar.|ایپس کی فہرست نہیں ہے؟ ایپ کی اطلاعات کی ترتیبات میں ڈسٹرب نہ کریں سے استثنا تلاش کریں۔
Quiet mode|Modo silencioso|خاموش موڈ
On|Activado|آن
Off|Desactivado|بند
Check settings|Revisa los ajustes|ترتیبات دیکھیں
Scheduled|Programado|وقت مقرر ہے
Allowed apps|Apps permitidas|اجازت والی ایپس
Choose allowed apps|Elegir apps permitidas|اجازت والی ایپس چنیں
Allow Do Not Disturb|Permitir No molestar|ڈسٹرب نہ کریں کی اجازت دیں
Allow timer alarms|Permitir alarmas del temporizador|ٹائمر کے الارم کی اجازت دیں
Turn on quiet mode|Activar modo silencioso|خاموش موڈ چلائیں
Turn off quiet mode|Desactivar modo silencioso|خاموش موڈ بند کریں
Silence app alerts during focus with Do Not Disturb. You can still open apps. Grove never reads your messages.|No molestar silencia los avisos mientras te concentras. Puedes abrir las apps. Grove nunca lee tus mensajes.|توجہ کے دوران ایپس کی اطلاعات خاموش رکھیں۔ آپ ایپس کھول سکتے ہیں۔ گروو آپ کے پیغامات نہیں پڑھتی۔
Quiet mode stays on during pauses and ends when you stop or reach your goal. Alarms, media, starred contacts, repeat calls and urgent alerts may still come through.|El silencio continúa en las pausas y termina al parar o alcanzar tu meta. Pueden sonar alarmas, multimedia, contactos favoritos, llamadas repetidas y alertas urgentes.|وقفے میں خاموشی برقرار رہتی ہے اور ٹائمر روکنے یا ہدف پورا ہونے پر ختم ہوتی ہے۔ الارم، میڈیا، پسندیدہ رابطے، بار بار آنے والی کالیں اور ہنگامی اطلاعات سنائی دے سکتی ہیں۔
Check Do Not Disturb in Android settings. Turn off Grove focus there if needed.|Revisa No molestar en Android. Si hace falta, desactiva Grove focus allí.|اینڈرائیڈ کی ترتیبات میں ڈسٹرب نہ کریں دیکھیں۔ ضرورت ہو تو وہاں Grove focus بند کریں۔
Allow alarms so Grove can end quiet mode when your screen is locked.|Permite las alarmas para que Grove finalice el silencio con la pantalla bloqueada.|الارم کی اجازت دیں تاکہ اسکرین لاک ہونے پر بھی گروو خاموش موڈ ختم کر سکے۔
Turn on Grove focus in Android settings to use this rule.|Activa Grove focus en Android para usar esta regla.|اس کے لیے اینڈرائیڈ کی ترتیبات میں Grove focus چلائیں۔
In Do Not Disturb, look for Apps. Add apps to hear their alerts. Remove them to silence them again. Options vary by phone.|Busca Apps en No molestar. Añade apps para oír sus avisos. Quítalas para silenciarlas. Las opciones varían según el teléfono.|ڈسٹرب نہ کریں میں ایپس تلاش کریں۔ جن ایپس کی اطلاعات سننا چاہتے ہیں انہیں شامل کریں۔ دوبارہ خاموش کرنے کے لیے فہرست سے ہٹائیں۔ ہر فون میں طریقہ الگ ہو سکتا ہے۔
These choices may also apply outside Grove when Do Not Disturb is on.|Estas opciones pueden aplicarse también fuera de Grove al activar No molestar.|ڈسٹرب نہ کریں چلنے پر یہ انتخاب گروو سے باہر بھی لاگو ہو سکتا ہے۔
Focus|Concentración|توجہ
Forest|Bosque|جنگل
Insights|Estadísticas|اعداد و شمار
Together|En compañía|ساتھ
Settings|Ajustes|ترتیبات
Close|Cerrar|بند کریں
Cancel|Cancelar|منسوخ کریں
Back|Volver|واپس
Next|Siguiente|اگلا
Previous|Anterior|پچھلا
Save|Guardar|محفوظ کریں
Done|Listo|مکمل
Retry|Reintentar|دوبارہ کوشش کریں
Yes|Sí|ہاں
No|No|نہیں
Focus time|Tiempo de concentración|توجہ کا وقت
Plant a tree|Plantar un árbol|درخت لگائیں
Give up|Abandonar|چھوڑ دیں
Keep growing|Sigue creciendo|بڑھتے رہیں
Finish|Terminar|مکمل کریں
Pause|Pausa|وقفہ
Resume|Continuar|جاری رکھیں
Countdown|Cuenta atrás|الٹی گنتی
Stopwatch|Cronómetro|سٹاپ واچ
Pomodoro|Pomodoro|پومودورو
Study|Estudiar|مطالعہ
Work|Trabajo|کام
Read|Leer|پڑھنا
Create|Crear|تخلیق
Unwind|Descansar|آرام
Quiet|Silencio|خاموشی
Your forest|Tu bosque|آپ کا جنگل
Tree nursery|Vivero|درختوں کی نرسری
Challenges|Retos|چیلنجز
Season|Temporada|موسم
Events|Eventos|تقریبات
All|Todos|سب
Today|Hoy|آج
Grown|Crecidos|بڑھے ہوئے
Withered|Marchitos|مرجھائے ہوئے
Garden|Jardín|باغ
Timeline|Cronología|ترتیب وار
All time|Todo el tiempo|تمام وقت
All intentions|Todas las intenciones|تمام مقاصد
All designs|Todos los diseños|تمام ڈیزائن
Day|Día|دن
Week|Semana|ہفتہ
Month|Mes|مہینہ
Year|Año|سال
Milestones|Logros|سنگ میل
What matters to you|Lo que te importa|آپ کے لیے اہم
Focus by tree design|Concentración por árbol|درخت کے مطابق توجہ
completed focus|concentración completada|مکمل توجہ
day streak|días consecutivos|مسلسل دن
Your daily intention|Tu objetivo diario|آپ کا روزانہ ہدف
A daily nudge|Un recordatorio diario|روزانہ یاد دہانی
Soundscapes|Paisajes sonoros|صوتی مناظر
Mix your own quiet place|Mezcla tu espacio tranquilo|اپنی پرسکون جگہ بنائیں
Preview selected sound|Escuchar la selección|منتخب آواز سنیں
Stop preview|Detener la muestra|پیش منظر بند کریں
Every feature is yours|Todas las funciones son tuyas|ہر سہولت آپ کی ہے
Pause on your terms|Pausa a tu manera|اپنی مرضی سے وقفہ
Allow pauses during gentle focus|Permitir pausas en sesiones suaves|نرم توجہ میں وقفے کی اجازت
Make a little extra time|Un poco más de tiempo|تھوڑا مزید وقت
Continue countdowns past the target|Continuar después del objetivo|ہدف کے بعد بھی جاری رکھیں
Pomodoro rhythm|Ritmo Pomodoro|پومودورو کی ترتیب
Short break|Descanso corto|مختصر وقفہ
Long break|Descanso largo|طویل وقفہ
Auto-start the next gentle focus block|Iniciar automáticamente el siguiente bloque suave|اگلی نرم توجہ خود شروع کریں
Save daily reminder|Guardar recordatorio|روزانہ یاد دہانی محفوظ کریں
Turn off daily reminder|Desactivar recordatorio|روزانہ یاد دہانی بند کریں
Add custom tag|Añadir etiqueta|اپنی ٹیگ شامل کریں
Manage planting rituals|Gestionar rutinas|محفوظ معمولات
Time Guard|Horario de bloqueo|حفاظتی اوقات
Add weekly window|Añadir horario semanal|ہفتہ وار وقت شامل کریں
Save protection settings|Guardar protección|حفاظتی ترتیبات محفوظ کریں
Remove window|Eliminar horario|وقت حذف کریں
Enabled|Activado|فعال
Your progress, safely kept|Tu progreso a salvo|آپ کی محفوظ پیش رفت
Export a backup|Exportar copia|بیک اپ برآمد کریں
Import a backup|Importar copia|بیک اپ درآمد کریں
Merge backup|Combinar copia|بیک اپ ملائیں
Export filtered sessions as CSV|Exportar sesiones filtradas como CSV|منتخب نشستیں CSV میں برآمد کریں
Reward collected|Recompensa recibida|انعام حاصل ہو گیا
Collect reward|Recibir recompensa|انعام حاصل کریں
Collect seasonal reward|Recibir recompensa de temporada|موسمی انعام حاصل کریں
Collect event reward|Recibir recompensa del evento|تقریب کا انعام حاصل کریں
All event rewards are free|Todas las recompensas son gratuitas|تقریب کے تمام انعام مفت ہیں
Coming to your garden|Próximamente en tu jardín|آپ کے باغ میں جلد
A forest of your own.|Un bosque propio.|آپ کا اپنا جنگل۔
Every forest starts small.|Todo bosque empieza pequeño.|ہر جنگل کی ابتدا چھوٹی ہوتی ہے۔
Your time, in perspective.|Tu tiempo, en perspectiva.|آپ کے وقت کی تصویر۔
A little breathing room.|Un momento para respirar.|سانس لینے کی تھوڑی جگہ۔
Breathe in|Inspira|سانس اندر لیں
Breathe out|Espira|سانس باہر نکالیں
Rest gently|Descansa suavemente|آہستہ آرام کریں
Well rested.|Has descansado.|آرام مکمل ہوا۔
A moment for you|Un momento para ti|آپ کے لیے ایک لمحہ
Start breathing guide|Comenzar respiración|سانس کی رہنمائی شروع کریں
Pause breathing guide|Pausar respiración|سانس کی رہنمائی روکیں
Begin another break|Empezar otro descanso|ایک اور وقفہ شروع کریں
Turn sound off|Apagar sonido|آواز بند کریں
Add gentle sound|Añadir sonido suave|نرم آواز شامل کریں
Gentle return|Regreso suave|نرم واپسی
Steady rhythm|Ritmo constante|مستقل رفتار
A quiet square|Un cuadrado tranquilo|پرسکون مربع
Slow evening|Atardecer lento|پرسکون شام
Let the out-breath soften. No breath holding.|Suelta el aire suavemente, sin retenerlo.|سانس آہستہ باہر نکالیں۔ روکنے کی ضرورت نہیں۔
An even, unhurried rhythm. Breathe at your own pace.|Un ritmo uniforme y tranquilo. Respira a tu ritmo.|ہموار اور پرسکون رفتار۔ اپنی سہولت سے سانس لیں۔
Optional gentle pauses. Skip holds if they feel uncomfortable.|Pausas opcionales. Omítelas si resultan incómodas.|ہلکے وقفے اختیاری ہیں۔ تکلیف ہو تو سانس نہ روکیں۔
A longer out-breath, without forcing it.|Suelta el aire más despacio, sin forzar.|بغیر زور لگائے سانس دیر تک باہر نکالیں۔
Soft rainfall|Lluvia suave|ہلکی بارش
Little stream|Arroyo|چھوٹی ندی
Night garden|Jardín nocturno|رات کا باغ
Warm brown noise|Ruido marrón cálido|نرم بھوری آواز
Ocean hush|Mar tranquilo|پرسکون سمندر
Open-sky wind|Viento al aire libre|کھلی فضا کی ہوا
Hearth glow|Calor del hogar|آتش دان کی گرمی
Soft harmonics|Armonías suaves|نرم ہم آہنگی
Rain in the clearing|Lluvia en el claro|کھلے میدان میں بارش
A quiet shoreline|Una orilla tranquila|پرسکون ساحل
Warm reading room|Sala de lectura acogedora|گرم مطالعہ گاہ
Night under the trees|Noche bajo los árboles|درختوں کے نیچے رات
Still water|Agua serena|ساکن پانی
Open sky|Cielo abierto|کھلا آسمان
Soft shelter|Refugio tranquilo|نرم پناہ
A place to return|Un lugar al que volver|واپسی کی جگہ
Language|Idioma|زبان
Interface language|Idioma de la interfaz|ایپ کی زبان
Save language|Guardar idioma|زبان محفوظ کریں
Saving language…|Guardando idioma…|زبان محفوظ ہو رہی ہے…
Core screens are translated. Some descriptions, tree names and technical messages remain in English. Your notes and saved records stay unchanged.|Las pantallas principales están traducidas. Algunas descripciones, nombres de árboles y mensajes técnicos siguen en inglés. Tus notas y registros no cambian.|بنیادی سکرینوں کا ترجمہ موجود ہے۔ کچھ وضاحتیں، درختوں کے نام اور تکنیکی پیغامات انگریزی میں ہیں۔ آپ کے نوٹس اور محفوظ ریکارڈ تبدیل نہیں ہوتے۔
Keep focusing|Sigue concentrado|توجہ جاری رکھیں
Keep this tree|Conservar este árbol|یہ درخت رکھیں
Show more trees|Mostrar más árboles|مزید درخت دکھائیں
Show more design insights|Ver más diseños|مزید ڈیزائن کے اعداد دکھائیں
My forest|Mi bosque|میرا جنگل
Save reflection|Guardar reflexión|خیالات محفوظ کریں
Sign in|Iniciar sesión|سائن ان کریں
Sign out|Cerrar sesión|سائن آؤٹ کریں
Send code|Enviar código|کوڈ بھیجیں
Verify code|Verificar código|کوڈ کی تصدیق کریں
Create room|Crear sala|کمرہ بنائیں
Join room|Unirse a una sala|کمرے میں شامل ہوں
Leave room|Salir de la sala|کمرہ چھوڑیں
Start together|Empezar juntos|ساتھ شروع کریں
Sync now|Sincronizar ahora|اب ہم وقت کریں
Friends|Amigos|دوست
Rankings|Clasificación|درجہ بندی
Accept|Aceptar|قبول کریں
Decline|Rechazar|رد کریں
Remove|Eliminar|حذف کریں
Clear|Borrar|صاف کریں
Search trees|Buscar árboles|درخت تلاش کریں
Owned|Disponibles|آپ کے درخت
Not owned|Sin conseguir|ابھی حاصل نہیں ہوئے
Free|Gratis|مفت
Unlocked|Desbloqueado|کھلا ہوا
Locked|Bloqueado|بند
{0} min|{0} min|{0} منٹ
{0} days|{0} días|{0} دن
{0} coins|{0} monedas|{0} سکے
{0} nursery coins|{0} monedas del vivero|نرسری کے {0} سکے
MINUTES OF INTENTION|MINUTOS CON PROPÓSITO|مقصد کے منٹ
TIME WELL SPENT|TIEMPO BIEN EMPLEADO|اچھا گزارا ہوا وقت
EXTRA TIME · FINISH WHEN READY|TIEMPO EXTRA · TERMINA CUANDO QUIERAS|اضافی وقت · جب چاہیں مکمل کریں
PAUSED · AUTO-RESUMES IN 5 MIN|EN PAUSA · CONTINÚA EN 5 MIN|وقفہ · ۵ منٹ بعد خود جاری ہوگا
Focus routines|Rutinas de concentración|توجہ کے معمولات
Choose a starting rhythm, then adjust it to fit your day. Changes stay on this device.|Elige un ritmo inicial y adáptalo a tu día. Los cambios permanecen en este dispositivo.|ابتدائی رفتار منتخب کریں، پھر اسے اپنے دن کے مطابق ڈھالیں۔ تبدیلیاں اسی آلے پر رہتی ہیں۔
Suggested from your sessions|Sugerido según tus sesiones|آپ کی نشستوں کی بنیاد پر تجویز
Use suggested plan for next session|Usar el plan sugerido en la próxima sesión|اگلی نشست کے لیے تجویز کردہ منصوبہ استعمال کریں
Starting your session. Routine changes are paused.|Iniciando tu sesión. Los cambios de rutina están en pausa.|آپ کی نشست شروع ہو رہی ہے۔ معمول کی تبدیلیاں عارضی طور پر روکی گئی ہیں۔
Retry loading routines|Reintentar cargar rutinas|معمولات دوبارہ لوڈ کریں
Loading routines…|Cargando rutinas…|معمولات لوڈ ہو رہے ہیں…
Cancel edit|Cancelar edición|ترمیم منسوخ کریں
Original, offline sound. No microphone or streaming required.|Sonidos originales sin conexión. No se necesita micrófono ni transmisión.|اصل آف لائن آوازیں۔ مائیکروفون یا اسٹریمنگ کی ضرورت نہیں۔
Saved mix name|Nombre de la mezcla guardada|محفوظ مکس کا نام
Name your mix|Pon nombre a tu mezcla|اپنے مکس کا نام دیں
Save current mix|Guardar mezcla actual|موجودہ مکس محفوظ کریں
Your saved mixes are full. Remove one to save another.|Has llegado al límite de mezclas guardadas. Elimina una para guardar otra.|محفوظ مکس کی حد پوری ہو گئی ہے۔ نیا محفوظ کرنے کے لیے ایک حذف کریں۔
Retry loading saved mixes|Reintentar cargar mezclas guardadas|محفوظ مکس دوبارہ لوڈ کریں
Screen-time perspective|Perspectiva del tiempo de pantalla|اسکرین ٹائم کا جائزہ
Phone usage reports require Grove’s native app and your phone’s permission.|Los informes de uso requieren la aplicación nativa de Grove y el permiso de tu teléfono.|فون کے استعمال کی رپورٹ کے لیے Grove کی فون ایپ اور فون کی اجازت درکار ہے۔
Your phone, in perspective|Tu teléfono, en perspectiva|آپ کے فون کا جائزہ
Usage reports stay in the device’s private report view, outside Grove backups, sync and leaderboards.|Los informes de uso permanecen en la vista privada del dispositivo, fuera de las copias, la sincronización y las clasificaciones de Grove.|استعمال کی رپورٹیں آلے کے نجی منظر میں رہتی ہیں، Grove کے بیک اپ، ہم وقت سازی اور درجہ بندی سے باہر۔
Seven days|Siete días|سات دن
Open private Screen Time report|Abrir informe privado de Tiempo de Uso|نجی اسکرین ٹائم رپورٹ کھولیں
Reading phone usage…|Leyendo el uso del teléfono…|فون کا استعمال پڑھا جا رہا ہے…
Refresh usage|Actualizar uso|استعمال تازہ کریں
Retry usage report|Reintentar informe de uso|استعمال کی رپورٹ دوبارہ کھولیں
Choose usage access in Settings|Elegir acceso al uso en Ajustes|ترتیبات میں استعمال کی اجازت منتخب کریں
Progress|Progreso|پیش رفت
Start focus|Empezar|شروع کریں
Start stopwatch|Iniciar cronómetro|سٹاپ واچ شروع کریں
Starting…|Iniciando…|شروع ہو رہا ہے…
Focusing|En curso|توجہ جاری ہے
Focusing together|En grupo|مل کر توجہ
Paused|En pausa|رکا ہوا ہے
Stop|Detener|روکیں
Timer type|Tipo de temporizador|ٹائمر کی قسم
Timer with breaks|Con descansos|وقفوں کے ساتھ
Choose a tree|Elegir árbol|درخت چنیں
Task and notes|Tarea y notas|کام اور نوٹس
Saved timers|Temporizadores guardados|محفوظ ٹائمر
Breathing exercises|Ejercicios de respiración|سانس کی مشقیں
Remove 5 minutes|Quitar 5 minutos|۵ منٹ کم کریں
Add 5 minutes|Añadir 5 minutos|۵ منٹ بڑھائیں
Finish the timer to grow a tree.|Completa el tiempo para cultivar un árbol.|درخت اگانے کے لیے ٹائمر مکمل کریں۔
Take a break after each timer.|Descansa después de cada sesión.|ہر ٹائمر کے بعد وقفہ لیں۔
Focus for at least 1 minute to grow a tree.|Concéntrate al menos 1 minuto para cultivar un árbol.|درخت اگانے کے لیے کم از کم ایک منٹ توجہ دیں۔
You can lock your phone. The timer will keep going.|Puedes bloquear el teléfono. El tiempo sigue corriendo.|فون لاک کرنے پر بھی ٹائمر چلتا رہے گا۔
Resumes automatically after 5 minutes.|Se reanuda después de 5 minutos.|پانچ منٹ بعد خود شروع ہو جائے گا۔
Extra time. Finish when ready.|Tiempo extra. Termina cuando quieras.|اضافی وقت۔ جب چاہیں ختم کریں۔
Timer and breaks|Temporizador y descansos|ٹائمر اور وقفے
Goals and reminders|Metas y avisos|اہداف اور یاد دہانیاں
Focus sounds|Sonidos|آوازیں
Tasks and colors|Tareas y colores|کام اور رنگ
Backup and restore|Copia y restauración|بیک اپ اور بحالی
Widget and about|Widget e información|ویجیٹ اور معلومات
Back to settings|Volver a ajustes|ترتیبات پر واپس
Daily goal|Meta diaria|روزانہ کا ہدف
Daily reminder|Aviso diario|روزانہ یاد دہانی
Pause the timer|Pausar el temporizador|ٹائمر روکیں
Break times|Descansos|وقفے کا وقت
Tree shop|Tienda de árboles|درختوں کی دکان
My progress|Mi progreso|میری پیش رفت
My timers|Mis temporizadores|میرے ٹائمر
Save this timer|Guardar temporizador|ٹائمر محفوظ کریں
See all trees|Ver todos los árboles|تمام درخت دیکھیں
What are you working on?|¿En qué estás trabajando?|آپ کیا کام کر رہے ہیں؟
Stop the timer?|¿Detener el temporizador?|ٹائمر روکیں؟
Keep going|Continuar|جاری رکھیں
Stop session|Terminar sesión|دور ختم کریں
If you stop now, this tree won’t grow and this time won’t count.|Si paras ahora, el árbol no crecerá y el tiempo no contará.|ابھی روکنے پر درخت نہیں اگے گا اور وقت شمار نہیں ہوگا۔
See my forest|Ver mi bosque|میرا جنگل دیکھیں
You grew a tree!|¡Ha crecido un árbol!|آپ نے درخت اگایا!
Session ended|Sesión finalizada|دور ختم ہوا
Note|Nota|نوٹ
See when you focused and for how long.|Consulta cuándo te concentraste y durante cuánto tiempo.|دیکھیں آپ نے کب اور کتنی دیر توجہ دی۔
Focus with friends or save your progress online.|Concéntrate con amigos o guarda tu progreso en línea.|دوستوں کے ساتھ توجہ دیں یا اپنی پیش رفت آن لائن محفوظ کریں۔
Choose how long to focus. The timer counts down to zero.|Elige el tiempo. El temporizador cuenta hasta cero.|وقت چنیں۔ ٹائمر صفر تک الٹی گنتی کرے گا۔
Count up from zero. Stop after 1 minute or more to grow a tree.|Empieza desde cero. Completa al menos un minuto para cultivar un árbol.|صفر سے گنتی شروع کریں۔ درخت اگانے کے لیے ایک منٹ یا زیادہ وقت مکمل کریں۔
Focus, then take a short break. Change break times in Settings.|Trabaja y descansa. Ajusta los descansos en Ajustes.|کام کریں، پھر وقفہ لیں۔ وقفے کا وقت ترتیبات میں بدلیں۔
History|Historial|تاریخ
Options|Opciones|اختیارات
Hide options|Ocultar opciones|اختیارات چھپائیں
Background|Fondo|پس منظر
Filter by time or task|Filtrar por tiempo o tarea|وقت یا کام کے مطابق دیکھیں
Hide filters|Ocultar filtros|فلٹر چھپائیں
Calendar and more details|Calendario y detalles|کیلنڈر اور مزید تفصیل
Hide details|Ocultar detalles|تفصیل چھپائیں
Discard|Descartar|منسوخ کریں
Discard this session?|¿Descartar esta sesión?|یہ دور منسوخ کریں؟
Let me pause the timer|Permitir pausas|ٹائمر روکنے کی اجازت دیں
Time by task|Tiempo por tarea|ہر کام کا وقت
Finish a timer to see your progress.|Completa una sesión para ver tu progreso.|پیش رفت دیکھنے کے لیے ایک ٹائمر مکمل کریں۔
The timer keeps going until you finish.|El tiempo sigue hasta que termines.|ٹائمر آپ کے ختم کرنے تک چلتا رہے گا۔
Grow your first tree|Haz crecer tu primer árbol|اپنا پہلا درخت اگائیں
Finish a focus session to add a tree here.|Completa una sesión para añadir un árbol aquí.|یہاں درخت لگانے کے لیے ایک دور مکمل کریں۔
Your first session|Tu primera sesión|آپ کا پہلا دور
Finish a timer to see your minutes, trees and daily progress here.|Completa una sesión para ver tus minutos, árboles y progreso diario.|اپنے منٹ، درخت اور روزانہ کی پیش رفت دیکھنے کے لیے ٹائمر مکمل کریں۔
Back to timer|Volver al temporizador|ٹائمر پر واپس
Choose a time|Elegir duración|وقت چنیں
Set a weekly goal|Crear meta semanal|ہفتہ وار ہدف بنائیں
Edit goal|Editar meta|ہدف بدلیں
Weekly goal|Meta semanal|ہفتہ وار ہدف
This week|Esta semana|اس ہفتے
left today|pendientes hoy|آج باقی ہیں
Weekly goal reached!|¡Meta semanal cumplida!|ہفتے کا ہدف مکمل!
Done for today!|¡Listo por hoy!|آج کا ہدف مکمل!
What do you want to do?|¿Qué quieres hacer?|آپ کیا کرنا چاہتے ہیں؟
Activity|Actividad|سرگرمی
For example, Programming|Por ejemplo, programar|مثلاً پروگرامنگ
How much time each week?|¿Cuánto tiempo por semana?|ہر ہفتے کتنا وقت؟
Hours|Horas|گھنٹے
Minutes|Minutos|منٹ
Save goal|Guardar meta|ہدف محفوظ کریں
Remove goal|Eliminar meta|ہدف ہٹائیں
Remove this goal? Your past sessions will stay saved.|¿Eliminar esta meta? Se conservarán las sesiones anteriores.|یہ ہدف ہٹائیں؟ پچھلے سیشن محفوظ رہیں گے۔
The week starts on Monday. Grove splits the time left across the remaining days. You can do it in short sessions.|La semana empieza el lunes. Grove reparte el tiempo entre los días que quedan. Puedes hacer sesiones cortas.|ہفتہ پیر سے شروع ہوتا ہے۔ گروو باقی وقت کو باقی دنوں میں بانٹ دیتا ہے۔ آپ تھوڑا تھوڑا کام کر سکتے ہیں۔
Use 1 minute to 168 hours. Minutes must be under 60.|Elige entre 1 minuto y 168 horas. Los minutos deben ser menos de 60.|ایک منٹ سے ۱۶۸ گھنٹے تک چنیں۔ منٹ ۶۰ سے کم ہوں۔
Use goal task|Usar la actividad de la meta|ہدف کا کام چنیں
This task won’t count toward your weekly goal.|Esta tarea no cuenta para tu meta semanal.|یہ کام ہفتہ وار ہدف میں شامل نہیں ہو گا۔
Change timer|Cambiar temporizador|ٹائمر بدلیں
More options|Más opciones|مزید اختیارات
Keep goal|Mantener meta|ہدف برقرار رکھیں`;
export const TRANSLATIONS: Record<'es'|'ur',Record<string,string>>={es:Object.create(null),ur:Object.create(null)};
for(const row of rows.split('\n')){const [en,es,ur]=row.split('|');if(!en||!es||!ur)throw new Error('Incomplete language row.');if(Object.hasOwn(TRANSLATIONS.es,en))throw new Error(`Duplicate language row: ${en}`);TRANSLATIONS.es[en]=es;TRANSLATIONS.ur[en]=ur;}
export function translateText(text:string,locale:Language):string {
  if(locale==='en')return text;
  const trim=text.trim().replace(/\s+/g,' '), table=TRANSLATIONS[locale];
  let value=Object.hasOwn(table,trim)?table[trim]:undefined;
  if(!value)for(const [key,translated] of Object.entries(table)){if(!key.includes('{0}'))continue;const [before,after]=key.split('{0}');if(trim.startsWith(before)&&trim.endsWith(after)){const middle=trim.slice(before.length,after?trim.length-after.length:undefined);if(/^\d+(?:\.\d+)?$/.test(middle)){value=translated.replace('{0}',middle);break;}}}
  return value?text.replace(text.trim(),value):text;
}
