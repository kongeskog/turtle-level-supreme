# Keep JS bridge methods intact under R8 minification!
-keepclassmembers class com.kongeskog.turtlelevel.MainActivity$AndroidBridge {
    @android.webkit.JavascriptInterface <methods>;
}
-keepattributes JavascriptInterface
