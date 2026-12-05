// Apple Health for the Insulin Buddy iPhone app: the native side of platform.health (js/core/platform-capacitor.js).
// Copy this file and MainViewController.swift into native/ios/App/App/ in Xcode (docs/IOS-PORT.md, "Apple Health").
//
// NOT YET COMPILED: written against Capacitor 9.1 and HealthKit, but it is first built on the Mac. The JavaScript side is
// unit-tested against a fake of this plugin (tests/unit/platform-capacitor.test.js), so the method names and the shapes
// below are the contract; fix any Swift compile error here rather than changing them.
//
//   requestAccess({ types })                 -> {}                     asks for insulin + carbs (write) and glucose (read)
//   writeInsulin({ id, ts, units, kind })    -> { id }                 kind "bolus" | "basal"; ts in ms since 1970
//   writeCarbs({ id, ts, grams })            -> { id }
//   remove({ id })                           -> {}
//   readGlucose({ fromMs, toMs })            -> { readings: [{ at, mgdl }] }
//
// `id` is the entry's piece id ("h-1790856000000:bolus") and becomes the sample's HKMetadataKeySyncIdentifier, with the
// write time as HKMetadataKeySyncVersion. Writing the same id again REPLACES the old sample (HealthKit does that itself),
// so an edit never doubles a dose, and remove() deletes by the same id. A refusal rejects with code "denied", which the
// app treats as permanent (no endless retries).

import Foundation
import Capacitor
import HealthKit

@objc(InsulinBuddyHealthPlugin)
public class InsulinBuddyHealthPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "InsulinBuddyHealthPlugin"
    public let jsName = "InsulinBuddyHealth"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "requestAccess", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "writeInsulin", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "writeCarbs", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "remove", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "readGlucose", returnType: CAPPluginReturnPromise)
    ]

    private let store = HKHealthStore()
    private let insulin = HKObjectType.quantityType(forIdentifier: .insulinDelivery)!
    private let carbs = HKObjectType.quantityType(forIdentifier: .dietaryCarbohydrates)!
    private let glucose = HKObjectType.quantityType(forIdentifier: .bloodGlucose)!
    private let mgdl = HKUnit(from: "mg/dL")

    private func ask(_ done: @escaping (Bool, Error?) -> Void) {
        guard HKHealthStore.isHealthDataAvailable() else { return done(false, nil) }
        store.requestAuthorization(toShare: [insulin, carbs], read: [glucose]) { ok, error in done(ok, error) }
    }

    /// Asks the first time; afterwards answers from what the person chose in Settings > Health.
    private func canWrite(_ type: HKQuantityType, _ call: CAPPluginCall, _ then: @escaping () -> Void) {
        switch store.authorizationStatus(for: type) {
        case .sharingAuthorized: then()
        case .sharingDenied: call.reject("Apple Health access was turned off for Insulin Buddy", "denied")
        default:
            ask { _, error in
                if let error = error { return call.reject(error.localizedDescription, "health", error) }
                if self.store.authorizationStatus(for: type) == .sharingAuthorized { then() }
                else { call.reject("Apple Health access was not allowed", "denied") }
            }
        }
    }

    private func save(_ type: HKQuantityType, _ quantity: HKQuantity, at ts: Double, id: String, extra: [String: Any], _ call: CAPPluginCall) {
        let when = Date(timeIntervalSince1970: ts / 1000)
        var meta: [String: Any] = [
            HKMetadataKeySyncIdentifier: id,
            HKMetadataKeySyncVersion: NSNumber(value: Int64(Date().timeIntervalSince1970 * 1000))
        ]
        for (k, v) in extra { meta[k] = v }
        let sample = HKQuantitySample(type: type, quantity: quantity, start: when, end: when, metadata: meta)
        store.save(sample) { ok, error in
            if ok { call.resolve(["id": id]) }
            else { call.reject(error?.localizedDescription ?? "Couldn't save to Apple Health", "health", error) }
        }
    }

    @objc func requestAccess(_ call: CAPPluginCall) {
        ask { ok, error in
            if let error = error { call.reject(error.localizedDescription, "health", error) }
            else if ok { call.resolve() }
            else { call.reject("Apple Health isn't available on this device", "unsupported") }
        }
    }

    @objc func writeInsulin(_ call: CAPPluginCall) {
        guard let id = call.getString("id"), let units = call.getDouble("units"), let ts = call.getDouble("ts"), units > 0 else {
            return call.reject("writeInsulin needs id, ts and units above 0", "bad-input")
        }
        let reason: HKInsulinDeliveryReason = call.getString("kind") == "basal" ? .basal : .bolus
        canWrite(insulin, call) {
            self.save(self.insulin, HKQuantity(unit: .internationalUnit(), doubleValue: units), at: ts, id: id,
                      extra: [HKMetadataKeyInsulinDeliveryReason: NSNumber(value: reason.rawValue)], call)
        }
    }

    @objc func writeCarbs(_ call: CAPPluginCall) {
        guard let id = call.getString("id"), let grams = call.getDouble("grams"), let ts = call.getDouble("ts"), grams > 0 else {
            return call.reject("writeCarbs needs id, ts and grams above 0", "bad-input")
        }
        canWrite(carbs, call) {
            self.save(self.carbs, HKQuantity(unit: .gram(), doubleValue: grams), at: ts, id: id, extra: [:], call)
        }
    }

    @objc func remove(_ call: CAPPluginCall) {
        guard let id = call.getString("id") else { return call.reject("remove needs an id", "bad-input") }
        let match = HKQuery.predicateForObjects(withMetadataKey: HKMetadataKeySyncIdentifier, allowedValues: [id])
        let type = id.hasSuffix(":carbs") ? carbs : insulin
        store.deleteObjects(of: type, predicate: match) { ok, _, error in
            if ok { call.resolve() }
            else { call.reject(error?.localizedDescription ?? "Couldn't remove from Apple Health", "health", error) }
        }
    }

    @objc func readGlucose(_ call: CAPPluginCall) {
        let from = Date(timeIntervalSince1970: call.getDouble("fromMs", 0) / 1000)
        let to = Date(timeIntervalSince1970: call.getDouble("toMs", Date().timeIntervalSince1970 * 1000) / 1000)
        let range = HKQuery.predicateForSamples(withStart: from, end: to, options: [])
        let oldestFirst = NSSortDescriptor(key: HKSampleSortIdentifierStartDate, ascending: true)
        let query = HKSampleQuery(sampleType: glucose, predicate: range, limit: HKObjectQueryNoLimit, sortDescriptors: [oldestFirst]) { _, samples, error in
            if let error = error { return call.reject(error.localizedDescription, "health", error) }
            let readings: [[String: Any]] = (samples as? [HKQuantitySample] ?? []).map {
                ["at": $0.startDate.timeIntervalSince1970 * 1000, "mgdl": $0.quantity.doubleValue(for: self.mgdl)]
            }
            call.resolve(["readings": readings])
        }
        store.execute(query)
    }
}
