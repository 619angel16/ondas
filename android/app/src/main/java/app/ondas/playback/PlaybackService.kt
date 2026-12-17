package app.ondas.playback

import android.Manifest
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Bitmap
import android.net.Uri
import android.os.Build
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.content.ContextCompat
import androidx.media3.common.util.BitmapLoader
import androidx.media3.common.util.UnstableApi
import androidx.media3.datasource.DataSourceBitmapLoader
import androidx.media3.session.MediaSession
import androidx.media3.session.MediaSessionService
import app.ondas.MainActivity
import app.ondas.R
import app.ondas.ui.art.CoverArt
import com.google.common.util.concurrent.Futures
import com.google.common.util.concurrent.ListenableFuture

/** Servicio en primer plano: mantiene la música sonando con la pantalla apagada. */
@UnstableApi
class PlaybackService : MediaSessionService() {
    private var session: MediaSession? = null

    override fun onCreate() {
        super.onCreate()
        val conductor = Conductor.get(this)
        val open = PendingIntent.getActivity(
            this, 0, Intent(this, MainActivity::class.java),
            PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT,
        )
        session = MediaSession.Builder(this, conductor.sessionPlayer)
            .setSessionActivity(open)
            .setBitmapLoader(CoverBitmapLoader(this, DataSourceBitmapLoader(this)))
            .build()
    }

    override fun onGetSession(controllerInfo: MediaSession.ControllerInfo): MediaSession? = session

    override fun onDestroy() {
        session?.run { release() }
        session = null
        super.onDestroy()
    }
}

/** Portadas generadas para la notificación y la pantalla de bloqueo. */
@UnstableApi
private class CoverBitmapLoader(private val context: Context, private val fallback: BitmapLoader) : BitmapLoader {
    override fun supportsMimeType(mimeType: String): Boolean = fallback.supportsMimeType(mimeType)
    override fun decodeBitmap(data: ByteArray): ListenableFuture<Bitmap> = fallback.decodeBitmap(data)
    override fun loadBitmap(uri: Uri): ListenableFuture<Bitmap> {
        if (uri.scheme == Conductor.ART_SCHEME) {
            val track = Conductor.get(context).catalog.track(uri.lastPathSegment)
                ?: return Futures.immediateFailedFuture(IllegalArgumentException("Sin portada"))
            return Futures.immediateFuture(CoverArt.bitmap(track, 512))
        }
        return fallback.loadBitmap(uri)
    }
}

/** Avisos del temporizador (fin del bloque o de la sesión). */
object Notifier {
    private const val CHANNEL = "timer"

    fun notify(context: Context, text: String) {
        if (Build.VERSION.SDK_INT >= 33 &&
            ContextCompat.checkSelfPermission(context, Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED
        ) return
        val nm = context.getSystemService(NotificationManager::class.java)
        if (nm.getNotificationChannel(CHANNEL) == null) {
            nm.createNotificationChannel(
                NotificationChannel(CHANNEL, "Temporizador", NotificationManager.IMPORTANCE_DEFAULT).apply {
                    description = "Avisos al terminar un bloque pomodoro o la sesión"
                    setSound(null, null)
                }
            )
        }
        val open = PendingIntent.getActivity(
            context, 1, Intent(context, MainActivity::class.java),
            PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT,
        )
        val n = NotificationCompat.Builder(context, CHANNEL)
            .setSmallIcon(R.drawable.ic_notification)
            .setContentTitle("Ondas")
            .setContentText(text)
            .setContentIntent(open)
            .setAutoCancel(true)
            .setSilent(true)
            .build()
        try {
            NotificationManagerCompat.from(context).notify(2, n)
        } catch (_: SecurityException) {
        }
    }
}
