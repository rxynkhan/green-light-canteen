// Checkout rules used by the browser through WebAssembly.
#include <cmath>

namespace {
constexpr double insufficientStock = -1;
constexpr double invalidLine = -2;

bool isWholeNumber(double value) {
    return std::isfinite(value) && std::floor(value) == value;
}
}

// Returns the updated total in PKR, or a negative error code.
// JavaScript calls this for every cart line before saving the order.
extern "C" double checkout_add_line(
    double runningTotal, double unitPrice, double quantity, double stock
) {
    if (!std::isfinite(runningTotal) || runningTotal < 0 ||
        !std::isfinite(unitPrice) || unitPrice < 1 ||
        !isWholeNumber(quantity) || quantity < 1 ||
        !isWholeNumber(stock) || stock < 0) {
        return invalidLine;
    }

    if (quantity > stock) {
        return insufficientStock;
    }

    const double total = runningTotal + unitPrice * quantity;
    return std::isfinite(total) ? total : invalidLine;
}
