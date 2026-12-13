/* =====================================================================
   NỘI DUNG CỦA TRANG, CHỈ CẦN SỬA FILE NÀY
   ---------------------------------------------------------------------
   - tenNguoiNhan:  tên hiện trên trang
   - tangMoQua:     phải xếp được bao nhiêu tầng thì mở món quà của Santa bí mật
   - loiMo, noiDung, goiY, kyTen:  chữ trong tấm thiệp quà (goiY để trống thì không hiện ô vàng)
         noiDung là danh sách các đoạn, mỗi đoạn đặt trong "..." và ngăn cách bằng dấu phẩy
   - phieuQua:  ba phiếu quà trong hộp
   - anh:  6 ảnh dùng để trang trí. cap là câu chú thích nhỏ hiện kèm ảnh
   ===================================================================== */

window.NOEL = {
  tenNguoiNhan: "Long",
  tangMoQua: 10,

  loiMo: "Gửi Long,",
  noiDung: [
    "Chúc Long sẽ có một mùa Noel thật ấm áp, hạnh phúc và nhiều niềm vui nha.",
    "Xếp quà đỉnh như thế thì chắc chắn là năm sau cũng sẽ đỉnh nóc kịch trần cho coi."
  ],
  goiY: "",
  kyTen: "Santa bí mật",

  // ba phiếu quà bay ra từ hộp, bấm vào để lật. Muốn đổi món thì sửa chữ ở đây
  phieuQua: ["1 gói bim bim", "1 cây kẹo mút", "1 đôi tất"],

  anh: [
    { src: "img/l1.jpg", cap: "Đêm 21/11, vẫn nhớ giơ chữ V" },
    { src: "img/l2.jpg", cap: "Đại diện chính thức của chữ V" },
    { src: "img/l3.jpg", cap: "Cầm thẻ trên tay mà vẫn chữ V" },
    { src: "img/l4.jpg", cap: "Ngồi ghế nhựa mà như chàng thơ" },
    { src: "img/l5.jpg", cap: "Ngày nhận bằng, tầng cao nhất đời" },
    { src: "img/l6.jpg", cap: "Bóng cam bí ẩn, hình như là Santa" }
  ]
};
