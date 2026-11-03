/* KHUMALO — site settings shared by the account and notification scripts. */
window.KH = window.KH || {};
KH.data = {
  /* Client accounts (Supabase). The publishable key is designed to be public: the database's
     row-level security decides what each signed-in client can see. Never put the secret key here. */
  /* Public key for app notifications (Web Push). The private key lives only in the hosting settings. */
  vapidPublicKey: 'BIFISyvcE2hFXg4S5E3uzqxLKgTDboi64uePDyL84KiBkvC-XA0btVnpX_6ZZvvYFUVWX0MxgZV08OOTfTTeN58',

  supabase: { url: 'https://tpftiiyswwlfqekqqrmm.supabase.co', key: 'sb_publishable_dm4EmBvYYRWYJE2an-EFJQ_0VBEkFte' }
};
