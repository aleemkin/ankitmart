import 'location_source.dart';

enum Sharing { off, starting, on, stopping }

/// What keeps a position from being sent just now. Sharing goes on by itself afterwards.
enum SharingTrouble { noAnswer, locationOff, noPosition }

/// The phone settings that solve what a [SharingNote] says.
enum SharingFix { app, location }

/// Why sharing didn't start, or stopped by itself. It stays on screen until it's closed, because
/// the phone may be in a pocket when it happens.
typedef SharingNote = ({String text, SharingFix? fix});

const SharingNote loginEnded = (text: 'Your admin login ended, so sharing stopped.', fix: null);

/// Why the phone's location can't be shared, or null when it can.
SharingNote? whyBlocked(LocationAccess access) => switch (access) {
  LocationAccess.ready => null,
  LocationAccess.off => (
    text: "Your phone's location is off. Turn it on, then tap Start delivery again.",
    fix: SharingFix.location,
  ),
  LocationAccess.denied => (
    text: 'To share where you are, allow AnkitMart to use your location.',
    fix: null,
  ),
  LocationAccess.deniedForever => (
    text: "AnkitMart isn't allowed to use your location. Allow it in the app's settings.",
    fix: SharingFix.app,
  ),
};
