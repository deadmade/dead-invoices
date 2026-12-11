{
  description = "dead-invoices dev shell";

  inputs.nixpkgs.url = "github:NixOS/nixpkgs/nixos-unstable";

  outputs = { nixpkgs, ... }: {
    devShells = nixpkgs.lib.genAttrs [ "x86_64-linux" "aarch64-linux" ] (system:
      let pkgs = nixpkgs.legacyPackages.${system}; in {
        default = pkgs.mkShell {
          packages = with pkgs; [
            rustup
            pkg-config
            webkitgtk_4_1
            gtk3
            libsoup_3
            openssl
            librsvg
            cargo-tauri
            dejavu_fonts
            gsettings-desktop-schemas
          ];

          FONTCONFIG_FILE = pkgs.makeFontsConf { fontDirectories = [ pkgs.dejavu_fonts ]; };
          WEBKIT_DISABLE_DMABUF_RENDERER = "1";

          # The GTK file chooser needs its schemas.
          shellHook = ''
            export XDG_DATA_DIRS=${pkgs.gsettings-desktop-schemas}/share/gsettings-schemas/${pkgs.gsettings-desktop-schemas.name}:${pkgs.gtk3}/share/gsettings-schemas/${pkgs.gtk3.name}:$XDG_DATA_DIRS
          '';
        };

        ui = pkgs.mkShell { packages = with pkgs; [ nodejs chromium ]; };
      });
  };
}
