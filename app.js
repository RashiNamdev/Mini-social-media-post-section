const express = require('express');
const app = express();
const userModel = require('./models/user');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const cookieParser = require('cookie-parser');
const postModel = require('./models/post');

app.set('view engine', 'ejs');
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(cookieParser());

app.get('/', (req, res) => {
  res.render('index');
});

app.get('/login', (req, res) => {
  res.render('login');
});

app.get('/profile', isLoggedIn, async (req, res) => {

  const user = await userModel.findOne({ 
    email: req.user.email 
  }).populate({
      path: 'posts',
      populate: {
          path: 'user'
      }
  });

  res.render('profile', { 
    user,
    posts: user.posts
  });

});


app.get('/like/:id', isLoggedIn, async (req, res) => {
    let post = await postModel.findOne({_id: req.params.id}).populate("user");

    if(post.likes.indexOf(req.user.userid) === -1){
        post.likes.push(req.user.userid);
    }
    else{
        post.likes.splice(post.likes.indexOf(req.user.userid), 1);
    }
    await post.save();
    res.redirect('/profile');       

});

// open edit page
app.get('/edit/:id', isLoggedIn, async (req, res) => {

    let post = await postModel.findOne({
        _id: req.params.id
    });


    res.render('edit', {
        post
    });

});



// update post
app.post('/update/:id', isLoggedIn, async (req, res) => {


    let post = await postModel.findOne({
        _id:req.params.id
    });


    // checking owner of post
    if(post.user.toString() !== req.user.userid){

        return res.status(403).send("You cannot edit this post");

    }


    post.content = req.body.content;

    await post.save();


    res.redirect('/profile');

});

app.post('/posts', isLoggedIn, async (req, res) => {
  let user = await userModel.findOne({ email: req.user.email });
  let {content} = req.body;
  let post = await postModel.create({
    user: user._id,
    content
  });
  user.posts.push(post._id);
  await user.save();
  res.redirect('/profile');

});

app.post('/register', async (req, res) => {
  const { username, name, age, email, password } = req.body;

  try {
    const existingUser = await userModel.findOne({ email });
    if (existingUser) {
      return res.status(400).send('User already exists');
    }

    const salt = await bcrypt.genSalt(10);
    const hash = await bcrypt.hash(password, salt);

    const user = new userModel({
      username,
      name,
      age,
      email,
      password: hash
    });

    await user.save();

    const token = jwt.sign(
      { email: user.email, userid: user._id },
      'shhhhh'
    );

   res.cookie('token', token);
return res.redirect('/profile');
  } catch (err) {
    console.log(err);
    return res.status(500).send('Something went wrong');
  }
});

app.post('/login', async (req, res) => {
  const { email, password } = req.body;

  try {
    const user = await userModel.findOne({ email });
    if (!user) {
      return res.status(404).send('User not found');
    }

    bcrypt.compare(password, user.password, (err, result) => {
      if (err) {
        return res.status(500).send('Error comparing password');
      }
      if (!result) {
        return res.status(401).send('Invalid password');
      }

      const token = jwt.sign(
        { email: user.email, userid: user._id },
        'shhhhh'
      );
      res.cookie('token', token);
      return res.redirect('/profile');
    });
  } catch (err) {
    console.log(err);
    return res.status(500).send('Something went wrong');
  }
});

app.get('/logout', (req, res) => {
  res.clearCookie('token');
  res.redirect('/login');
});

function isLoggedIn(req, res, next) {
  const token = req.cookies.token;

  if (!token) {
    return res.redirect('/login');
  }

  try {
    const data = jwt.verify(token, 'shhhhh');
    req.user = data;
    next();
  } catch (err) {
    return res.redirect('/login');
  }
}

app.listen(3000, () => {
  console.log('Server running at http://localhost:3000');
});