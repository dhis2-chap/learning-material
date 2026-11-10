# Development shell: `nix-shell`, then `pnpm install` and `pnpm dev`.
{ pkgs ? import <nixpkgs> { } }:

pkgs.mkShell {
  packages = with pkgs; [
    nodejs_22
    pnpm
    git
  ];
}
