import { socials } from "./socials";

const link = (key: (typeof socials)[number]["key"]) => socials.find((s) => s.key === key)!.href;

export const contact = {
  linkedin: link("linkedin"),
  x: link("x"),
  github: link("github"),
  /**
   * The Visme form. Off because Visme answers "Access Denied" and shows visitors
   * an empty frame. Fix it in the Visme account, then set this to true.
   */
  showForm: false,
  visme: { url: "6vz0z647-animated-online-contact-form", id: "183937", title: "Contact form" },
};
