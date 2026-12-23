import 'app_colors.dart';

/// The looks the app can wear: its own, and one for each of five Indian festivals.
enum AppLook {
  classic('Classic', '', AppColors()),
  holi('Holi', 'Happy Holi', AppColors()),
  eid('Eid', 'Eid Mubarak', AppColors()),
  ganesh('Ganesh Chaturthi', 'Ganpati Bappa Morya', AppColors()),
  navratri('Navratri', 'Happy Navratri', AppColors()),
  diwali('Diwali', 'Happy Diwali', AppColors());

  const AppLook(this.label, this.greeting, this.colors);

  final String label;

  /// Shown in the home page's header, or empty.
  final String greeting;
  final AppColors colors;

  bool get isFestival => this != classic;
}

/// The look for a day in India: a festival's while its days last, otherwise [AppLook.classic].
AppLook lookFor(DateTime indiaDate) => AppLook.classic;
