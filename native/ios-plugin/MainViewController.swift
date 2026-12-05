// Registers the app's own Apple Health plugin with Capacitor. In Xcode, set the view controller in Main.storyboard to
// MainViewController (Identity inspector > Custom Class, module App), as docs/IOS-PORT.md describes.
// NOT YET COMPILED: first built on the Mac.

import UIKit
import Capacitor

class MainViewController: CAPBridgeViewController {
    override open func capacitorDidLoad() {
        bridge?.registerPluginInstance(InsulinBuddyHealthPlugin())
    }
}
