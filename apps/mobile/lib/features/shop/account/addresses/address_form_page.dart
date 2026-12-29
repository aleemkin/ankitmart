import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:get/get.dart';

import '../../../../core/api/api.dart';
import '../../../../core/api/resource.dart';
import '../../../../core/theme/app_colors.dart';
import '../../../../core/widgets/common.dart';
import '../../../../core/widgets/scoped.dart';
import '../../../../core/widgets/shop_bar.dart';
import '../../../../core/widgets/states.dart';
import '../../orders/login_invite.dart';
import '../close_page.dart';
import '../labeled_field.dart';
import 'address_form_controller.dart';
import 'address_label.dart';
import 'address_map.dart';

/// What the page shows once it's loaded; the address is null when it doesn't exist any more.
typedef _Loaded = ({AddressDraft? draft});

/// Adds an address, or edits the one with [id]. Closes with the saved address's id.
class AddressFormPage extends StatefulWidget {
  const AddressFormPage({super.key, this.id});
  final String? id;

  @override
  State<AddressFormPage> createState() => _AddressFormPageState();
}

class _AddressFormPageState extends State<AddressFormPage> {
  late final _start = Resource<_Loaded>(() async => (draft: await AddressDraft.load(widget.id)));

  late final Worker _login;

  @override
  void initState() {
    super.initState();
    _start.load();
    // A form that is open keeps what was typed, unless somebody else logs in.
    _login = ever(shopApi.session.loggedIn, (loggedIn) {
      if (!loggedIn) return;
      if (_start.data.value?.draft?.isSomebodyElses ?? false) _start.reset();
      if (_start.data.value == null) _start.load();
    });
  }

  @override
  void dispose() {
    _login.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: ShopBar(title: Text(widget.id == null ? 'Add address' : 'Edit address')),
    body: SafeArea(
      child: Obx(() {
        if (_start.data.value == null && !shopApi.session.loggedIn.value) {
          return LoginInvite(
            message: widget.id == null
                ? 'Log in to add an address.'
                : 'Log in to edit your address.',
          );
        }
        return ResourceView(
          resource: _start,
          refresh: false,
          builder: (context, loaded) {
            final draft = loaded.draft;
            if (draft != null) return _AddressForm(draft, key: ObjectKey(draft));
            return EmptyState(
              icon: Icons.location_off_outlined,
              title: 'Address not found',
              message: 'It may have been deleted.',
              action: 'Go back',
              onAction: () => closePage<String>(context),
            );
          },
        );
      }),
    ),
  );
}

class _AddressForm extends StatefulWidget {
  const _AddressForm(this.draft, {super.key});
  final AddressDraft draft;

  @override
  State<_AddressForm> createState() => _AddressFormState();
}

class _AddressFormState extends State<_AddressForm> {
  final _places = {for (final field in AddressField.values) field: GlobalKey()};

  /// The first mistake is often off screen from the Save button.
  void _reveal(AddressField field) {
    final place = _places[field]?.currentContext;
    if (place == null) return;
    Scrollable.ensureVisible(
      place,
      alignment: 0.1,
      duration: MediaQuery.disableAnimationsOf(context)
          ? Duration.zero
          : const Duration(milliseconds: 250),
    );
  }

  @override
  Widget build(BuildContext context) => Scoped(
    create: () => AddressFormController(
      widget.draft,
      onSaved: (id) => closePage(context, id),
      onInvalid: _reveal,
    ),
    builder: (context, form) => SingleChildScrollView(
      padding: const EdgeInsets.fromLTRB(16, 0, 16, 32),
      child: Obx(() {
        final errors = Map.of(form.errors);
        final saving = form.saving.value;
        final notServed = form.notServed.value;
        final pinError = errors[AddressField.location];
        return Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          spacing: 18,
          children: [
            Column(
              key: _places[AddressField.location],
              crossAxisAlignment: CrossAxisAlignment.stretch,
              spacing: 8,
              children: [
                const Text(
                  'Pin your door on the map',
                  style: TextStyle(fontWeight: FontWeight.w700),
                ),
                if (pinError != null)
                  Text(
                    pinError,
                    style: TextStyle(
                      height: 1.4,
                      color: context.colors.danger,
                      fontWeight: FontWeight.w600,
                    ),
                  ),
                AddressMap(
                  start: widget.draft.pin,
                  unlock: form.isNew ? 'Set the pin on the map' : 'Move the pin',
                  onPlaced: form.placePin,
                  onRough: form.unplacePin,
                ),
              ],
            ),
            LabeledField(
              key: _places[AddressField.line1],
              label: 'House / flat, building, street',
              controller: form.line1,
              error: errors[AddressField.line1],
              maxLength: 200,
              capitalization: TextCapitalization.words,
              keyboardType: TextInputType.streetAddress,
              autofillHints: const [AutofillHints.fullStreetAddress],
              onChanged: (_) => form.clearError(AddressField.line1),
            ),
            LabeledField(
              key: _places[AddressField.landmark],
              label: 'Landmark',
              optional: true,
              hint: 'Near the temple, opposite the school…',
              controller: form.landmark,
              error: errors[AddressField.landmark],
              maxLength: 100,
              capitalization: TextCapitalization.sentences,
              onChanged: (_) => form.clearError(AddressField.landmark),
            ),
            LabeledField(
              key: _places[AddressField.pincode],
              label: 'Pincode',
              controller: form.pincode,
              error: errors[AddressField.pincode],
              maxLength: 6,
              keyboardType: TextInputType.number,
              autofillHints: const [AutofillHints.postalCode],
              formatters: [FilteringTextInputFormatter.digitsOnly],
              onChanged: (_) {
                form.clearError(AddressField.pincode);
                // The pin may only have been too far from the pincode typed before.
                form.clearError(AddressField.location);
                form.checkPincode();
              },
            ),
            if (notServed != null)
              Notice(
                tone: NoticeTone.warning,
                icon: Icons.location_off_outlined,
                message:
                    "We're not delivering to $notServed right now. You can still save this address.",
              ),
            LabeledField(
              key: _places[AddressField.name],
              label: 'Name of the person receiving',
              controller: form.name,
              error: errors[AddressField.name],
              maxLength: 60,
              capitalization: TextCapitalization.words,
              keyboardType: TextInputType.name,
              autofillHints: const [AutofillHints.name],
              onChanged: (_) => form.clearError(AddressField.name),
            ),
            PhoneField(
              key: _places[AddressField.phone],
              label: 'Their mobile number',
              controller: form.phone,
              error: errors[AddressField.phone],
              action: TextInputAction.done,
              onChanged: (_) => form.clearError(AddressField.phone),
            ),
            AddressLabelField(
              key: _places[AddressField.label],
              controller: form.label,
              error: errors[AddressField.label],
              onChanged: () => form.clearError(AddressField.label),
            ),
            // A first address is the default anyway, and the default one stays it.
            if (!widget.draft.isDefault)
              CheckboxListTile(
                value: form.isDefault.value,
                onChanged: (value) => form.isDefault.value = value ?? false,
                controlAffinity: ListTileControlAffinity.leading,
                contentPadding: EdgeInsets.zero,
                title: const Text('Use this address by default'),
              ),
            if (!form.isNew)
              Text(
                "Orders you've already placed keep the old address.",
                style: TextStyle(color: context.colors.ink2),
              ),
            BusyButton(
              label: saving ? 'Saving…' : 'Save address',
              onPressed: saving ? null : form.save,
            ),
          ],
        );
      }),
    ),
  );
}
