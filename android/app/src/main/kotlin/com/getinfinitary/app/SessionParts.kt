package com.getinfinitary.app

import androidx.compose.runtime.Composable
import androidx.compose.runtime.State
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.derivedStateOf
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.runtime.staticCompositionLocalOf
import kotlinx.coroutines.flow.StateFlow

/**
 * The part of one of the session's records a page shows, which draws the page again only when that part changes, never at
 * every arrival (docs/android/ui-thread.md). `part` is kept from the first composition with these
 * `keys`, so name in them whatever else it reads.
 */
@Composable
internal fun <T, R> StateFlow<T>.collectPart(vararg keys: Any?, part: (T) -> R): State<R> {
    val whole by collectAsState()
    return remember(this, *keys) { derivedStateOf { part(whole) } }
}

/** Hears `workspace` or a card's id each time the workspace or that card's page is drawn again, which only a test counts. */
internal val LocalDrawn = staticCompositionLocalOf<(String) -> Unit> { {} }
