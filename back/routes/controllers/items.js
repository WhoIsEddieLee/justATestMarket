const fs = require("fs");
const Ad = require("../../models/ad");
const pool = require("../../db");

const countItems = (req, res) => {
  const subString = req.query.subString;
  const categoryId = req.query.categoryId;
  const subCategoryId = req.query.subCategoryId;
  const userId = req.query.userId;
  const countOptions = {};
  if (subString) {
    countOptions["textInfo.title"] = new RegExp(subString, "gi");
  }
  if (categoryId) {
    countOptions["textInfo.category"] = categoryId;
  }
  if (subCategoryId) {
    countOptions["textInfo.subCategory"] = subCategoryId;
  }
  if (userId) {
    countOptions["textInfo.sellerId"] = userId;
  }
  Ad.count(countOptions)
    .then((number) => res.status(200).json(number))
    .catch((error) => console.error("The error occured: ", error.message));
};

const getItems = (req, res) => {
  const {
    query: {
      categoryId,
      field,
      order,
      page,
      perPage,
      subString,
      subCategoryId,
    },
  } = req;
  // const order = query.order === "asc" ? 1 : -1;
  // const field = query.field === "price" ? "textInfo.price" : "creationDate";

  const sorting =
    field && order ? `ORDER BY '${field}' ${order.toUpperCase()}` : "";

  let condition;

  const subStringCondition = `text_info ->> 'title' iLIKE '%${subString}%'`;
  const categoryCondition = `text_info ->> 'category' = '${categoryId}'`;
  const subCategoryCondition = `text_info ->> 'subCategory' = '${subCategoryId}'`;

  if (subString) {
    if (categoryId)
      condition = `${subStringCondition} AND ${categoryCondition}`;
    else if (subCategoryId)
      condition = `${subStringCondition} AND ${subCategoryCondition}`;
    else condition = subStringCondition;
  } else if (!subString) {
    if (categoryId) condition = categoryCondition;
    else if (subCategoryId) condition = subCategoryCondition;
    else condition = true;
  }

  pool
    .query(
      `SELECT text_info, images FROM items
        WHERE ${condition} AND 'text_info' is not NULL
        ${sorting}
        LIMIT ${perPage}
        OFFSET ${(page - 1) * perPage}
      `
    )
    .then((ads) => res.status(200).json(ads))
    .catch((error) => console.error("The error occured: ", error.message));
  // Ad.find(searchOptions(), {
  //   images: { $elemMatch: { main: true } },
  // })
  //   .sort(sortingOptions)
  //   .collation({ locale: "en_US", numericOrdering: true })
};

const deleteItem = (req, res) => {
  pool
    .query(
      `DELETE FROM items WHERE creation_date = '${req.params.creationDate}'`
    )
    .then(() => res.json("The ad is deleted."))
    .catch((error) => console.error("The error occured: ", error.message));
};

const postItem = (req, res) => {
  pool
    .query(
      `INSERT INTO items (images, text_info, creation_date) VALUES (
      '${JSON.stringify(
        (req.files &&
          req.files.map((el, i) => {
            return {
              id: `${el.filename}_${el.size}_${i}`,
              data: fs.readFileSync(el.path),
              contentType: "image/jpg",
            };
          })) ||
          []
      )}',
      '${JSON.stringify(req.body.ad)}',
      '${req.body.creationDate}'
    )`
    )
    .then(() => res.status(200).json("The ad is posted."))
    .catch((error) => console.error("The error occured: ", error.message));
};

const deleteUnsavedItem = (req, res) => {
  pool
    .query(
      `
    DELETE FROM items WHERE creation_date = '${req.params.creationDate}' AND text_info = '{}'
  `
    )
    .then(() => res.status(200).json("The unsaved Ad is deleted."))
    .catch((error) => console.error("The error occured: ", error.message));
};

const addImages = (req, res) => {
  Ad.updateOne(
    { creationDate: req.body.creationDate },
    {
      $push: {
        images: {
          $each: req.files.map((el, i) => {
            return {
              id: `${el.filename}_${el.size}_${i}`,
              data: fs.readFileSync(el.path),
              contentType: "image/jpg",
            };
          }),
        },
      },
    }
  )
    .then(() => res.status(200).json("The images are added."))
    .catch((error) => console.error("The error occured: ", error.message));
};

const getImages = (req, res) => {
  Ad.find({ creationDate: req.params.creationDate }, { images: true })
    .then((images) => res.status(200).json(images))
    .catch((error) => console.error("The error occured: ", error.message));
};

const deleteImage = (req, res) => {
  Ad.updateOne(
    { creationDate: req.body.creationDate },
    {
      $pull: {
        images: {
          id: req.params.id,
        },
      },
    }
  )
    .then(() => res.status(200).json("The image is deleted."))
    .catch((error) => console.error("The error occured: ", error.message));
};

const finishItem = (req, res) => {
  Ad.updateOne(
    {
      creationDate: req.params.creationDate,
    },
    {
      $set: {
        textInfo: req.body.ad,
      },
    }
  )
    .then(() =>
      Ad.updateOne(
        {
          creationDate: req.params.creationDate,
          "images.id": req.body.mainPictureId,
        },
        {
          $set: {
            "images.$.main": true,
          },
        }
      )
    )
    .then(() => res.status(200).json("The ad is finished."))
    .catch((error) => console.error("The error occured: ", error.message));
};

const getItem = (req, res) => {
  Ad.findOne({ _id: req.params.id })
    .then((ad) => res.status(200).json(ad))
    .catch((error) => console.error("The error occured: ", error.message));
};

const getMyItems = (req, res) => {
  const page = +req.query.page;
  const perPage = +req.query.perPage;

  Ad.find({ "textInfo.sellerId": req.params.userId })
    .limit(perPage)
    .skip((page - 1) * perPage)
    .then((ads) => res.status(200).json(ads))
    .catch((error) => console.error("The error occured: ", error.message));
};

const getItemsBriefly = (req, res) => {
  Ad.find(
    { _id: { $in: JSON.parse(req.query.adsIds) } },
    {
      images: { $elemMatch: { main: true } },
      "textInfo.title": true,
    }
  )
    .then((ads) => res.status(200).json(ads))
    .catch((error) => console.error("The error occured: ", error.message));
};

module.exports = {
  getItems,
  countItems,
  getImages,
  getMyItems,
  postItem,
  finishItem,
  addImages,
  deleteImage,
  deleteItem,
  deleteUnsavedItem,
  getItem,
  getItemsBriefly,
};
