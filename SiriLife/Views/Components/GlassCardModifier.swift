import SwiftUI

extension Color {
    static let synvySapphire = Color(red: 0.263, green: 0.533, blue: 0.961)
    static let synvyAmethyst = Color(red: 0.510, green: 0.392, blue: 0.910)
}

public struct GlassCardModifier: ViewModifier {
    @Environment(\.colorScheme) var colorScheme
    var cornerRadius: CGFloat = 22
    var padding: CGFloat = 16

    public func body(content: Content) -> some View {
        content
            .padding(padding)
            .background(
                RoundedRectangle(cornerRadius: cornerRadius, style: .continuous)
                    .fill(colorScheme == .dark ? Color(red: 0.114, green: 0.122, blue: 0.173) : Color.white)
                    .shadow(color: Color.synvyAmethyst.opacity(colorScheme == .dark ? 0.10 : 0.07), radius: 10, x: 0, y: 4)
            )
            .overlay(
                RoundedRectangle(cornerRadius: cornerRadius, style: .continuous)
                    .stroke(colorScheme == .dark ? Color.white.opacity(0.08) : Color.synvyAmethyst.opacity(0.12), lineWidth: 1)
            )
    }
}

public extension View {
    func glassCard(cornerRadius: CGFloat = 22, padding: CGFloat = 16) -> some View {
        self.modifier(GlassCardModifier(cornerRadius: cornerRadius, padding: padding))
    }
}
